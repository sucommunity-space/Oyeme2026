<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\TcaRespuesta;

class CuestionarioController extends Controller
{
    /**
     * Guardar o actualizar cuestionario del paciente logueado
     */
    public function store(Request $request)
    {
        $user = auth()->user();

        $apoderado = $user->apoderado;
        if (!$apoderado || $apoderado->pacientes->isEmpty()) {
            return response()->json(['message' => 'Paciente no encontrado'], 404);
        }

        $paciente = $apoderado->pacientes->first();

        // Validación de todos los campos del cuestionario
        $validated = $request->validate([
            'p1_como_te_sientes' => 'nullable|string',
            'p2_evitas_comidas' => 'nullable|string',
            'p2_cuales_evitas' => 'nullable|string',
            'p3_sueles_comer' => 'nullable|string',
            'p4_culpa_despues_comer' => 'nullable|string',
            'p5_espejo' => 'nullable|string',
            'p6_comparacion_chicas' => 'nullable|string',
            'p7_cambiar_algo' => 'nullable|string',
            'p7_que_cambiarias' => 'nullable|string',
            'p8_parte_favorita' => 'nullable|string',
            'p9_veces_comes' => 'nullable|string',
            'p10_ejercicio_compensar' => 'nullable|string',
            'p11_horarios_comida' => 'nullable|string',
            'p12_saltar_comidas' => 'nullable|string',
            'p13_estado_animo' => 'nullable|string',
            'p14_estado_animo_comida' => 'nullable|string',
            'p15_presion_familiar' => 'nullable|string',
            'p16_tranquilidad_felicidad' => 'nullable|string',
            'p17_con_quien_hablas' => 'nullable|string',
            'p18_familia_entendimiento' => 'nullable|string',
            'p19_amigos_entendimiento' => 'nullable|string',
            'p20_quiere_apoyo' => 'nullable|string',
        ]);

        // Crear o actualizar cuestionario único por paciente
        $cuestionario = TcaRespuesta::updateOrCreate(
            ['paciente_id' => $paciente->id],
            array_merge(['paciente_id' => $paciente->id], $validated)
        );

        return response()->json([
            'message' => 'Cuestionario guardado correctamente',
            'data' => $cuestionario
        ], 201);
    }

    /**
     * Mostrar cuestionario del paciente logueado
     */
    public function showByPaciente($pacienteId)
{
    $cuestionario = TcaRespuesta::where('paciente_id', $pacienteId)->first();

    if (!$cuestionario) {
        return response()->json(['message' => 'No se encontró cuestionario para este paciente'], 404);
    }

    return response()->json($cuestionario);
}

    public function show()
    {
        $user = auth()->user();

        $apoderado = $user->apoderado;
        if (!$apoderado || $apoderado->pacientes->isEmpty()) {
            return response()->json(['message' => 'Paciente no encontrado'], 404);
        }

        $paciente = $apoderado->pacientes->first();
        $cuestionario = TcaRespuesta::where('paciente_id', $paciente->id)->first();

        if (!$cuestionario) {
            return response()->json(null, 404);
        }

        return response()->json($cuestionario);
    }
}
