<?php

namespace App\Http\Controllers\Atencion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tratamiento;
use App\Models\Paciente;
use App\Models\Facilitadora;
use App\Models\AsignacionStaff;
use Illuminate\Support\Facades\Auth;

class TratamientoController extends Controller
{
    /**
     * Listar apoderados y pacientes asignados al facilitador logueado
     */
    public function getBeneficiarios()
    {
        $userId = Auth::id();

        // Validar que el usuario sea facilitador
        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        // Buscar apoderados asignados a este facilitador
        $apoderados = AsignacionStaff::with('apoderado.usuario')
            ->where('facilitadora_usuario_id', $userId)
            ->get()
            ->pluck('apoderado');


        // Obtener pacientes hijos de esos apoderados
        $pacientes = Paciente::whereIn('apoderado_id', $apoderados->pluck('id'))->get();

        return response()->json([
            'apoderados' => $apoderados,
            'pacientes'  => $pacientes,
        ]);
    }

    /**
     * Listar tratamientos del facilitador logueado
     */
    public function index()
    {
        $userId = Auth::id();

        // Buscar facilitadora asociada al usuario logueado
        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        // Solo tratamientos creados por este facilitador
        $tratamientos = Tratamiento::with([
            'paciente',
            'apoderado'
        ])
            ->where('facilitadora_id', $facilitadora->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($tratamientos);
    }

    /**
     * Registrar un nuevo tratamiento
     */
    public function store(Request $request)
    {
        $userId = Auth::id();

        // Obtener facilitadora asociada al usuario logueado
        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        // Validar campos básicos
        $request->validate([
            'paciente_id'   => 'nullable|exists:paciente,id',
            'apoderado_id'  => 'nullable|exists:apoderado,id',
            'fecha_inicio'  => 'required|date',
            'diagnostico'   => 'required|string|max:255',
            'objetivos'     => 'required|string',
            'intervenciones' => 'nullable|string',
            'frecuencia'    => 'required|in:1 vez/semana,2 veces/semana,Quincenal,Mensual',
            'semanas'       => 'required|integer|min:1',
            'responsable_nombre' => 'nullable|string|max:255',
            'medicacion'    => 'nullable|string',
            'prioridad'     => 'required|in:alta,media,baja',
            'seguimiento'   => 'nullable|string',
            'recomendaciones' => 'nullable|string',
        ]);

        // Validación: debe existir uno y solo uno
        if (($request->filled('paciente_id') && $request->filled('apoderado_id')) ||
            (!$request->filled('paciente_id') && !$request->filled('apoderado_id'))
        ) {
            return response()->json([
                'message' => 'Debe seleccionar un paciente O un apoderado, no ambos.'
            ], 422);
        }

        // Validación de pertenencia
        if ($request->filled('apoderado_id')) {
            $existe = AsignacionStaff::where('apoderado_id', $request->apoderado_id)
                ->where('facilitadora_usuario_id', $userId)
                ->exists();

            if (!$existe) {
                return response()->json([
                    'message' => 'El apoderado no está asignado a este facilitador.'
                ], 403);
            }
        }

        if ($request->filled('paciente_id')) {
            $paciente = Paciente::with('apoderado')->findOrFail($request->paciente_id);
            $existe = AsignacionStaff::where('apoderado_id', $paciente->apoderado_id)
                ->where('facilitadora_usuario_id', $userId)
                ->exists();

            if (!$existe) {
                return response()->json([
                    'message' => 'El paciente no está asignado a este facilitador.'
                ], 403);
            }
        }

        // Crear tratamiento
        $tratamiento = Tratamiento::create([
            'paciente_id'   => $request->paciente_id,
            'apoderado_id'  => $request->apoderado_id,
            'facilitadora_id' => $facilitadora->id,
            'fecha_inicio'  => $request->fecha_inicio,
            'diagnostico'   => $request->diagnostico,
            'objetivos'     => $request->objetivos,
            'intervenciones' => $request->intervenciones,
            'frecuencia'    => $request->frecuencia,
            'semanas'       => $request->semanas,
            'responsable_nombre' => $request->responsable_nombre,
            'medicacion'    => $request->medicacion,
            'prioridad'     => $request->prioridad,
            'seguimiento'   => $request->seguimiento,
            'recomendaciones' => $request->recomendaciones,
        ]);

        return response()->json($tratamiento, 201);
    }
}
