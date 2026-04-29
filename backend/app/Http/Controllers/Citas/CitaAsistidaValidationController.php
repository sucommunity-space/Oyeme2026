<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CitaAsistidaValidationController extends Controller
{
    /**
     * POST /api/citas/asistida/validar
     * Valida si el horario de la cita tiene solapes y si cumple con la regla de 24 horas.
     */
    public function __invoke(Request $request): JsonResponse
    {
        // Validar parámetros del request
        $data = $request->validate([
            'num_documento'   => 'required|string|min:8|max:20',
            'profesional_id'  => 'required|integer',
            'fecha'            => 'required|date_format:Y-m-d',
            'hora'             => 'required|string',
            'slot_minutos'    => 'required|integer|min:10|max:240',
        ]);

        // Datos de entrada
        $profesionalId = (int) $data['profesional_id'];
        $fecha         = (string) $data['fecha'];
        $horaInicio    = (string) $data['hora'];
        $slotMin       = (int) $data['slot_minutos'];
        $doc           = (string) $data['num_documento'];

        // Verificar la validez del profesional
        $rolNombre = DB::table('rol')
            ->join('users', 'users.rol_id', '=', 'rol.id')
            ->where('users.id', $profesionalId)
            ->value('rol.nombre');

        if (!in_array($rolNombre, ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares', 'Doctora'], true)) {
            return response()->json(['message' => 'El profesional seleccionado no es válido para este tipo de cita.'], 422);
        }

        // Calcular la hora de inicio y de fin
        try {
            $inicio = Carbon::createFromFormat('Y-m-d H:i', "{$fecha} {$horaInicio}");
            $fin    = (clone $inicio)->addMinutes($slotMin);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Fecha u hora inválida.'], 422);
        }

        // Verificar que la cita sea al menos 24 horas en el futuro
        if ($inicio->lt(now()->addDay())) {
            return response()->json(['message' => 'Las citas deben agendarse con al menos 24 horas de anticipación.'], 422);
        }

        // Verificar solape con otras citas
        $fechaFormato = $inicio->format('Y-m-d');
        $horaInicioFormato = $inicio->format('H:i:s');
        $horaFinFormato = $fin->format('H:i:s');

        $solape = DB::table('cita')
            ->where('profesional_id', $profesionalId)
            ->where('fecha', $fechaFormato)
            ->where('estado', 'programada')
            ->where(function ($q) use ($horaInicioFormato, $horaFinFormato) {
                $q->where('hora_inicio', '<', $horaFinFormato)
                  ->where('hora_fin', '>', $horaInicioFormato);
            })
            ->exists();

        if ($solape) {
            return response()->json(['message' => 'El horario de la cita ya está ocupado.'], 409);
        }

        return response()->json(['message' => 'Horario válido y disponible.'], 200);
    }
}
