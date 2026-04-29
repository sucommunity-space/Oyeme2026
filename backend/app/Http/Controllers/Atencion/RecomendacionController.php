<?php

namespace App\Http\Controllers\Atencion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Recomendacion;
use App\Models\RecomendacionArchivo;
use App\Models\Paciente;
use App\Models\Mentora;
use App\Models\AsignacionStaff;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class RecomendacionController extends Controller
{
    /**
     * Listar apoderados y pacientes asignados a la mentora logueada
     */
    public function getBeneficiarios()
    {
        $userId = Auth::id();

        $mentora = Mentora::where('usuario_id', $userId)->firstOrFail();

        // Apoderados asignados a esta mentora
        $apoderados = AsignacionStaff::with('apoderado.usuario')
            ->where('facilitadora_usuario_id', $userId)
            ->get()
            ->pluck('apoderado');

        // Pacientes hijos de esos apoderados
        $pacientes = Paciente::whereIn('apoderado_id', $apoderados->pluck('id'))->get();

        return response()->json([
            'apoderados' => $apoderados,
            'pacientes'  => $pacientes,
        ]);
    }

    /**
     * Listar recomendaciones de la mentora logueada
     */
    public function index()
    {
        $userId = Auth::id();
        $mentora = Mentora::where('usuario_id', $userId)->firstOrFail();

        $recomendaciones = Recomendacion::with(['paciente', 'apoderado', 'archivos'])
            ->where('mentora_id', $mentora->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($recomendaciones);
    }

    /**
     * Registrar nueva recomendación
     */
    public function store(Request $request)
    {
        $userId = Auth::id();
        $mentora = Mentora::where('usuario_id', $userId)->firstOrFail();

        $request->validate([
            'paciente_id'   => 'nullable|exists:paciente,id',
            'apoderado_id'  => 'nullable|exists:apoderado,id',
            'titulo'        => 'required|string|max:255',
            'descripcion'   => 'required|string',
        ]);

        // Validar que haya uno y solo uno
        if (($request->filled('paciente_id') && $request->filled('apoderado_id')) ||
            (!$request->filled('paciente_id') && !$request->filled('apoderado_id'))
        ) {
            return response()->json([
                'message' => 'Debe seleccionar un paciente O un apoderado, no ambos.'
            ], 422);
        }

        // Validar pertenencia
        if ($request->filled('apoderado_id')) {
            $existe = AsignacionStaff::where('apoderado_id', $request->apoderado_id)
                ->where('facilitadora_usuario_id', $userId)
                ->exists();
            if (!$existe) {
                return response()->json([
                    'message' => 'El apoderado no está asignado a esta mentora.'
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
                    'message' => 'El paciente no está asignado a esta mentora.'
                ], 403);
            }
        }

        // Crear recomendación
        $recomendacion = Recomendacion::create([
            'paciente_id'   => $request->paciente_id,
            'apoderado_id'  => $request->apoderado_id,
            'mentora_id'    => $mentora->id,
            'titulo'        => $request->titulo,
            'descripcion'   => $request->descripcion,
            'recomendacion' => $request->descripcion, // 🔹 llenar campo obligatorio
        ]);


        return response()->json($recomendacion, 201);
    }

    /**
     * Subir archivos asociados a una recomendación
     */
    public function uploadArchivo(Request $request, $recomendacionId)
    {
        $userId = Auth::id();
        $mentora = Mentora::where('usuario_id', $userId)->firstOrFail();

        $recomendacion = Recomendacion::where('id', $recomendacionId)
            ->where('mentora_id', $mentora->id)
            ->firstOrFail();

        $request->validate([
            'archivos.*' => 'required|file|max:5120',
        ]);

        $archivosGuardados = [];
        foreach ($request->file('archivos', []) as $archivo) {
            $path = $archivo->store('recomendaciones', 'public');

            $archivoDB = RecomendacionArchivo::create([
                'recomendacion_id' => $recomendacion->id,
                'nombre_original'  => $archivo->getClientOriginalName(),
                'path'             => $path,
                'mime_type'        => $archivo->getMimeType(),
                'size_bytes'       => $archivo->getSize(),
            ]);

            $archivosGuardados[] = $archivoDB;
        }

        return response()->json([
            'message' => 'Archivos subidos correctamente',
            'archivos' => $archivosGuardados,
        ], 201);
    }

    /**
     * Listar archivos de una recomendación
     */
    public function archivos($recomendacionId)
    {
        $userId = Auth::id();
        $mentora = Mentora::where('usuario_id', $userId)->firstOrFail();

        $recomendacion = Recomendacion::where('id', $recomendacionId)
            ->where('mentora_id', $mentora->id)
            ->firstOrFail();

        return response()->json($recomendacion->archivos);
    }
}
