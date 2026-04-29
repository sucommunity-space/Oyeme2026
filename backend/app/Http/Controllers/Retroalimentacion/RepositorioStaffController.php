<?php

namespace App\Http\Controllers\Retroalimentacion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

// Modelos
use App\Models\Atencion;
use App\Models\Tratamiento;
use App\Models\Recomendacion;

class RepositorioStaffController extends Controller
{
    /**
     * GET /api/retroalimentacion-staff
     * Filtros:
     */
    public function index(Request $request)
    {
        $user = $request->user();

        // Resolver mis ids de staff
        $facilitadoraId = (int) DB::table('facilitadora')->where('usuario_id', $user->id)->value('id');
        $mentoraId      = (int) DB::table('mentora')->where('usuario_id', $user->id)->value('id');

        if (!$facilitadoraId && !$mentoraId) {
            return response()->json(['message' => 'No eres personal registrador (facilitadora/mentora).'], 403);
        }

        $seccion = $request->query('seccion'); // 'atencion' | 'tratamiento' | 'recomendacion' | null
        $pacienteId = $request->query('paciente_id'); // opcional
        $para = $request->query('para'); // 'paciente' | 'apoderado' | null
        $q = trim((string) $request->query('q', ''));
        $desde = $this->validateDate($request->query('desde'));
        $hasta = $this->validateDate($request->query('hasta'));

        if ($desde === false || $hasta === false) {
            return response()->json(['message' => 'Formato de fecha inválido. Use YYYY-MM-DD.'], 422);
        }
        if ($seccion && !in_array($seccion, ['atencion', 'tratamiento', 'recomendacion'], true)) {
            return response()->json(['message' => 'Sección inválida'], 422);
        }
        if ($para && !in_array($para, ['paciente', 'apoderado'], true)) {
            return response()->json(['message' => 'Filtro "para" inválido'], 422);
        }

        $between = function ($col) use ($desde, $hasta) {
            return function ($qq) use ($col, $desde, $hasta) {
                if ($desde && $hasta)       $qq->whereBetween($col, [$desde, $hasta]);
                elseif ($desde)             $qq->whereDate($col, '>=', $desde);
                elseif ($hasta)             $qq->whereDate($col, '<=', $hasta);
            };
        };

        /* 
         ATENCIONES (facilitadora)
        */
        $atenciones = collect();
        if ((!$seccion || $seccion === 'atencion') && $facilitadoraId) {
            $atenciones = Atencion::query()
                ->where('facilitadora_id', $facilitadoraId)
                ->when($para === 'paciente', fn($qq) => $qq->whereNotNull('paciente_id'))
                ->when($para === 'apoderado', fn($qq) => $qq->whereNotNull('apoderado_id'))
                ->when($pacienteId, fn($qq) => $qq->where('paciente_id', (int) $pacienteId))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('tipo_atencion', 'like', "%$q%")
                          ->orWhere('estado', 'like', "%$q%")
                          ->orWhere('observaciones', 'like', "%$q%");
                    });
                })
                ->when($desde || $hasta, $between('fecha_atencion'))
                ->with(['archivos' => fn($sub) => $sub->orderBy('id', 'desc')])
                ->orderByDesc('fecha_atencion')
                ->get();

            // Prefetch nombres destinatarios
            [$pacMap, $apoUserMap] = $this->prefetchNombres($atenciones->pluck('paciente_id'), $atenciones->pluck('apoderado_id'));

            $atenciones = $atenciones->map(function ($a) use ($pacMap, $apoUserMap) {
                $dest = $this->buildDest($a->paciente_id, $a->apoderado_id, $pacMap, $apoUserMap);
                return [
                    'id'               => $a->id,
                    'fecha_atencion'   => $a->fecha_atencion,
                    'tipo_atencion'    => $a->tipo_atencion,
                    'duracion_minutos' => $a->duracion_minutos,
                    'estado'           => $a->estado,
                    'observaciones'    => $a->observaciones,
                    'atendido'         => $dest, // <- Paciente/Apoderado + nombre
                    'archivos'         => $a->archivos->map(fn($x) => [
                        'id'              => $x->id,
                        'nombre_original' => $x->nombre_original,
                        'path'            => $x->path,
                        'mime_type'       => $x->mime_type,
                        'size_bytes'      => $x->size_bytes,
                    ])->values(),
                ];
            });
        }

        /* 
         TRATAMIENTOS (facilitadora)
        */
        $tratamientos = collect();
        if ((!$seccion || $seccion === 'tratamiento') && $facilitadoraId) {
            $tratamientos = Tratamiento::query()
                ->where('facilitadora_id', $facilitadoraId)
                ->when($para === 'paciente', fn($qq) => $qq->whereNotNull('paciente_id'))
                ->when($para === 'apoderado', fn($qq) => $qq->whereNotNull('apoderado_id'))
                ->when($pacienteId, fn($qq) => $qq->where('paciente_id', (int) $pacienteId))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('diagnostico', 'like', "%$q%")
                          ->orWhere('objetivos', 'like', "%$q%")
                          ->orWhere('intervenciones', 'like', "%$q%")
                          ->orWhere('recomendaciones', 'like', "%$q%");
                    });
                })
                ->when($desde || $hasta, $between('fecha_inicio'))
                ->orderByDesc('fecha_inicio')
                ->get();

            [$pacMap, $apoUserMap] = $this->prefetchNombres($tratamientos->pluck('paciente_id'), $tratamientos->pluck('apoderado_id'));

            $tratamientos = $tratamientos->map(function ($t) use ($pacMap, $apoUserMap) {
                $dest = $this->buildDest($t->paciente_id, $t->apoderado_id, $pacMap, $apoUserMap);
                return [
                    'id'                 => $t->id,
                    'fecha_inicio'       => $t->fecha_inicio,
                    'diagnostico'        => $t->diagnostico,
                    'objetivos'          => $t->objetivos,
                    'intervenciones'     => $t->intervenciones,
                    'frecuencia'         => $t->frecuencia,
                    'semanas'            => $t->semanas,
                    'responsable_nombre' => $t->responsable_nombre,
                    'medicacion'         => $t->medicacion,
                    'prioridad'          => $t->prioridad,
                    'seguimiento'        => $t->seguimiento,
                    'recomendaciones'    => $t->recomendaciones,
                    'atendido'           => $dest,
                ];
            });
        }

        /*
         RECOMENDACIONES (mentora)
        */
        $recomendaciones = collect();
        if ((!$seccion || $seccion === 'recomendacion') && $mentoraId) {
            $recomendaciones = Recomendacion::query()
                ->where('mentora_id', $mentoraId)
                ->when($para === 'paciente', fn($qq) => $qq->whereNotNull('paciente_id'))
                ->when($para === 'apoderado', fn($qq) => $qq->whereNotNull('apoderado_id'))
                ->when($pacienteId, fn($qq) => $qq->where('paciente_id', (int) $pacienteId))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('recomendacion', 'like', "%$q%")
                          ->orWhere('categoria', 'like', "%$q%")
                          ->orWhere('prioridad', 'like', "%$q%");
                    });
                })
                // No hay fecha propia, usamos created_at para filtro
                ->when(($desde || $hasta), $between('created_at'))
                ->with(['archivos' => fn($sub) => $sub->orderBy('id', 'desc')])
                ->orderByDesc('id')
                ->get();

            [$pacMap, $apoUserMap] = $this->prefetchNombres($recomendaciones->pluck('paciente_id'), $recomendaciones->pluck('apoderado_id'));

            $recomendaciones = $recomendaciones->map(function ($r) use ($pacMap, $apoUserMap) {
                $dest = $this->buildDest($r->paciente_id, $r->apoderado_id, $pacMap, $apoUserMap);
                return [
                    'id'            => $r->id,
                    'recomendacion' => $r->recomendacion,
                    'categoria'     => $r->categoria,
                    'prioridad'     => $r->prioridad,
                    'atendido'      => $dest,
                    'archivos'      => $r->archivos->map(fn($x) => [
                        'id'              => $x->id,
                        'nombre_original' => $x->nombre_original,
                        'path'            => $x->path,
                        'mime_type'       => $x->mime_type,
                        'size_bytes'      => $x->size_bytes,
                    ])->values(),
                ];
            });
        }

        return response()->json([
            'filtros' => [
                'seccion'    => $seccion,
                'paciente_id'=> $pacienteId ? (int) $pacienteId : null,
                'para'       => $para,
                'q'          => $q ?: null,
                'desde'      => $desde,
                'hasta'      => $hasta,
            ],
            'totales' => [
                'atencion'      => $atenciones->count(),
                'tratamiento'   => $tratamientos->count(),
                'recomendacion' => $recomendaciones->count(),
            ],
            'data' => [
                'atencion'      => $atenciones,
                'tratamiento'   => $tratamientos,
                'recomendacion' => $recomendaciones,
            ],
        ]);
    }

    /**
     * GET /api/retroalimentacion-staff/archivo/{tipo}/{archivoId}?inline=0|1
     * tipo: 'atencion' | 'recomendacion'
     * Autoriza que el archivo pertenezca a un registro mío (facilitadora o mentora).
     */
    public function descargarArchivo(Request $request, string $tipo, int $archivoId)
    {
        $user = $request->user();

        $facilitadoraId = (int) DB::table('facilitadora')->where('usuario_id', $user->id)->value('id');
        $mentoraId      = (int) DB::table('mentora')->where('usuario_id', $user->id)->value('id');

        if (!in_array($tipo, ['atencion', 'recomendacion'], true)) {
            return response()->json(['message' => 'Tipo inválido'], 422);
        }

        $disk = Storage::disk('public');
        $inline = (bool) $request->boolean('inline', false);

        if ($tipo === 'atencion') {
            $archivo = DB::table('atencion_archivo')->where('id', $archivoId)->first();
            if (!$archivo) return response()->json(['message' => 'Archivo no encontrado'], 404);

            $registro = DB::table('atencion')->where('id', $archivo->atencion_id)->first();
            if (!$registro) return response()->json(['message' => 'Registro no encontrado'], 404);

            if (!$facilitadoraId || (int) $registro->facilitadora_id !== $facilitadoraId) {
                return response()->json(['message' => 'No autorizado'], 403);
            }

            if (!$archivo->path || !$disk->exists($archivo->path)) {
                return response()->json(['message' => 'Archivo no disponible'], 404);
            }

            $fullPath = $disk->path($archivo->path);
            $filename = $archivo->nombre_original ?: basename($archivo->path);
            $mime     = $archivo->mime_type ?: 'application/octet-stream';

            if ($inline) {
                return response()->file($fullPath, [
                    'Content-Type'        => $mime,
                    'Content-Disposition' => "inline; filename*=UTF-8''" . rawurlencode($filename),
                ]);
            }
            return response()->download($fullPath, $filename, ['Content-Type' => $mime]);
        }

        // tipo === 'recomendacion'
        $archivo = DB::table('recomendacion_archivo')->where('id', $archivoId)->first();
        if (!$archivo) return response()->json(['message' => 'Archivo no encontrado'], 404);

        $registro = DB::table('recomendacion')->where('id', $archivo->recomendacion_id)->first();
        if (!$registro) return response()->json(['message' => 'Registro no encontrado'], 404);

        if (!$mentoraId || (int) $registro->mentora_id !== $mentoraId) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        if (!$archivo->path || !$disk->exists($archivo->path)) {
            return response()->json(['message' => 'Archivo no disponible'], 404);
        }

        $fullPath = $disk->path($archivo->path);
        $filename = $archivo->nombre_original ?: basename($archivo->path);
        $mime     = $archivo->mime_type ?: 'application/octet-stream';

        if ($inline) {
            return response()->file($fullPath, [
                'Content-Type'        => $mime,
                'Content-Disposition' => "inline; filename*=UTF-8''" . rawurlencode($filename),
            ]);
        }
        return response()->download($fullPath, $filename, ['Content-Type' => $mime]);
    }

    /*Helpers*/

    private function validateDate($s)
    {
        if (!$s) return null;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $s)) return false;
        try {
            $d = Carbon::createFromFormat('Y-m-d', $s);
            return $d && $d->format('Y-m-d') === $s ? $s : false;
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Prefetch nombres de paciente y apoderado(usuario) para armar "atendido".
     * @return array [pacMap, apoUserMap]
     */
    private function prefetchNombres($pacienteIds, $apoderadoIds)
    {
        $pacIds = collect($pacienteIds)->filter()->unique()->values();
        $apoIds = collect($apoderadoIds)->filter()->unique()->values();

        $pacMap = $pacIds->isNotEmpty()
            ? DB::table('paciente')->whereIn('id', $pacIds)->get()->keyBy('id')
            : collect();

        $apoMap = $apoIds->isNotEmpty()
            ? DB::table('apoderado')->whereIn('id', $apoIds)->get()->keyBy('id')
            : collect();

        $apoUserIds = $apoMap->pluck('usuario_id')->filter()->unique()->values();

        $userMap = $apoUserIds->isNotEmpty()
            ? DB::table('users')->whereIn('id', $apoUserIds)->get()->keyBy('id')
            : collect();

        // Mapa directo apoderado_id -> userRow
        $apoUserMap = collect();
        foreach ($apoMap as $apoId => $apoRow) {
            if ($apoRow && $apoRow->usuario_id && $userMap->has($apoRow->usuario_id)) {
                $apoUserMap->put($apoId, $userMap->get($apoRow->usuario_id));
            }
        }

        return [$pacMap, $apoUserMap];
    }

    /**
     * Construye descriptor del destinatario.
     */
    private function buildDest($pacienteId, $apoderadoId, $pacMap, $apoUserMap)
    {
        if ($pacienteId && $pacMap->has($pacienteId)) {
            $p = $pacMap->get($pacienteId);
            $nombre = trim(($p->nombre ?? '') . ' ' . ($p->apellido_paterno ?? '') . ' ' . ($p->apellido_materno ?? ''));
            $nombre = preg_replace('/\s+/', ' ', $nombre);
            return [
                'tipo'   => 'paciente',
                'id'     => (int) $pacienteId,
                'nombre' => $nombre ?: ('Paciente #' . $pacienteId),
            ];
        }
        if ($apoderadoId && $apoUserMap->has($apoderadoId)) {
            $u = $apoUserMap->get($apoderadoId);
            $nombre = trim(($u->nombre ?? '') . ' ' . ($u->ape_paterno ?? '') . ' ' . ($u->ape_materno ?? ''));
            $nombre = preg_replace('/\s+/', ' ', $nombre);
            return [
                'tipo'   => 'apoderado',
                'id'     => (int) $apoderadoId,
                'nombre' => $nombre ?: ('Apoderado #' . $apoderadoId),
            ];
        }
        // Fallback
        return [
            'tipo'   => $pacienteId ? 'paciente' : ($apoderadoId ? 'apoderado' : null),
            'id'     => $pacienteId ?: $apoderadoId,
            'nombre' => '—',
        ];
    }
}
