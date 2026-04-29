<?php

namespace App\Http\Controllers\Atencion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Atencion;
use App\Models\Paciente;
use App\Models\Facilitadora;
use App\Models\AsignacionStaff;
use App\Models\AtencionArchivo;
use Illuminate\Support\Facades\Auth;

class AtencionController extends Controller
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
     * Listar atenciones del facilitador logueado
     */
    public function index()
    {
        $userId = Auth::id();

        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        $atenciones = Atencion::with([
            'paciente',
            'apoderado'
        ])
            ->where('facilitadora_id', $facilitadora->id)
            ->orderBy('fecha_atencion', 'desc')
            ->get();

        return response()->json($atenciones);
    }

    /**
     * Registrar una nueva atención
     */
    public function store(Request $request)
    {
        $userId = Auth::id();

        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        $request->validate([
            'paciente_id'   => 'nullable|exists:paciente,id',
            'apoderado_id'  => 'nullable|exists:apoderado,id',
            'fecha_atencion' => 'required|date',
            'tipo_atencion' => 'required|in:consulta,seguimiento,emergencia',
            'duracion_minutos' => 'required|integer|min:15',
            'estado'        => 'required|in:pendiente,en_progreso,completada,cancelada',
            'observaciones' => 'nullable|string',
        ]);

        // Validación: solo uno de paciente/apoderado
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

        // Crear atención
        $atencion = Atencion::create([
            'paciente_id'   => $request->paciente_id,
            'apoderado_id'  => $request->apoderado_id,
            'facilitadora_id' => $facilitadora->id,
            'fecha_atencion' => $request->fecha_atencion,
            'tipo_atencion' => $request->tipo_atencion,
            'duracion_minutos' => $request->duracion_minutos,
            'estado'        => $request->estado,
            'observaciones' => $request->observaciones,
        ]);

        return response()->json($atencion, 201);
    }
    public function uploadArchivo(Request $request, $atencionId)
    {
        $userId = Auth::id();

        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        // Validar que la atención existe y pertenece a este facilitador
        $atencion = Atencion::where('id', $atencionId)
            ->where('facilitadora_id', $facilitadora->id)
            ->firstOrFail();

        $request->validate([
            'archivos.*' => 'required|file|max:5120', // máx 5MB por archivo
        ]);

        $archivosGuardados = [];

        foreach ($request->file('archivos', []) as $archivo) {
            $path = $archivo->store('atenciones', 'public');

            $archivoDB = AtencionArchivo::create([
                'atencion_id'     => $atencion->id,
                'nombre_original' => $archivo->getClientOriginalName(),
                'path'            => $path,
                'mime_type'       => $archivo->getMimeType(),
                'size_bytes'      => $archivo->getSize(),
            ]);

            $archivosGuardados[] = $archivoDB;
        }

        return response()->json([
            'message' => 'Archivos subidos correctamente',
            'archivos' => $archivosGuardados,
        ], 201);
    }

    /**
     * Listar archivos de una atención
     */
    public function archivos($atencionId)
    {
        $userId = Auth::id();
        $facilitadora = Facilitadora::where('usuario_id', $userId)->firstOrFail();

        $atencion = Atencion::where('id', $atencionId)
            ->where('facilitadora_id', $facilitadora->id)
            ->firstOrFail();

        return response()->json($atencion->archivos);
    }
}
