<?php

namespace App\Http\Controllers\Retroalimentacion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

// Modelos
use App\Models\TcaRespuesta;
use App\Models\Atencion;
use App\Models\Recomendacion;
use App\Models\Tratamiento;
use App\Models\Apoderado;
use App\Models\Paciente;

class RetroalimentacionController extends Controller
{
    /**
     * GET /api/retroalimentacion/{perfil}/{id}
     */
    public function showHistorial(Request $request, string $perfil, int $id)
    {
        // Usuario autenticado (Sanctum vía middleware)
        $user = $request->user();

        // --- Fallback estilo Citas: si perfil/id vienen "auto" o 0, intenta deducirlos del header Perfil-Activo ---
        $perfil = strtolower((string) $perfil);
        $id     = (int) $id;

        if ($perfil === 'auto' || $id === 0) {
            $paHeader = (string) $request->header('Perfil-Activo', '');

            if ($paHeader === 'apoderado') {
                // apoderado del token
                $apoId = (int) DB::table('apoderado')->where('usuario_id', $user->id)->value('id');
                if ($apoId) {
                    $perfil = 'apoderado';
                    $id     = $apoId;
                }
            } else {
                // paciente:<ID> | "<ID>" | ?paciente_id=
                $pacienteActivo = null;
                if (Str::startsWith($paHeader, 'paciente:')) {
                    $pacienteActivo = (int) substr($paHeader, strlen('paciente:'));
                } elseif (ctype_digit($paHeader)) {
                    $pacienteActivo = (int) $paHeader;
                } elseif ($request->query('paciente_id')) {
                    $pacienteActivo = (int) $request->query('paciente_id');
                }

                if ($pacienteActivo) {
                    $perfil = 'paciente';
                    $id     = $pacienteActivo;
                }
            }
        }

        // Si tras el fallback aún no hay perfil/id válidos, error amable
        if (!in_array($perfil, ['paciente', 'apoderado']) || $id <= 0) {
            return response()->json([
                'message' => 'Faltan parámetros: envía {perfil}/{id} o usa el header Perfil-Activo.',
            ], 422);
        }

        // Validación de perfil
        if (!in_array($perfil, ['paciente', 'apoderado'])) {
            return response()->json(['message' => 'Perfil inválido'], 422);
        }

        // Autorización estricta
        if ($perfil === 'apoderado') {
            $apoderado = Apoderado::find($id);
            if (!$apoderado) {
                return response()->json(['message' => 'Apoderado no encontrado'], 404);
            }
            if (!$user->apoderado || (int) $user->apoderado->id !== (int) $apoderado->id) {
                return response()->json(['message' => 'No autorizado'], 403);
            }
        } else { // perfil === 'paciente'
            $paciente = Paciente::find($id);
            if (!$paciente) {
                return response()->json(['message' => 'Paciente no encontrado'], 404);
            }
            if (!$user->apoderado || (int) $paciente->apoderado_id !== (int) $user->apoderado->id) {
                return response()->json(['message' => 'No autorizado'], 403);
            }
        }

        // 3) Filtros (chips/búsqueda/fechas)
        $allowedSections = ['atencion', 'recomendacion', 'tratamiento', 'tca'];
        $seccion = $request->query('seccion'); // 'atencion' | 'recomendacion' | 'tratamiento' | 'tca' | null (todas)
        if ($seccion !== null) {
            $seccion = strtolower((string) $seccion);
            if (!in_array($seccion, $allowedSections, true)) {
                return response()->json(['message' => 'Sección inválida'], 422);
            }
            if ($seccion === 'tca' && $perfil !== 'paciente') {
                return response()->json(['message' => 'La sección TCA solo está disponible para perfil paciente'], 422);
            }
        }

        $q     = trim((string) $request->query('q', '')); // búsqueda general
        $desde = $request->query('desde'); // YYYY-MM-DD
        $hasta = $request->query('hasta'); // YYYY-MM-DD

        $validateDate = function ($s) {
            if (!$s) return null;
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $s)) return false;
            try {
                $d = Carbon::createFromFormat('Y-m-d', $s);
                return $d && $d->format('Y-m-d') === $s ? $s : false;
            } catch (\Throwable $e) {
                return false;
            }
        };

        $desde = $validateDate($desde);
        $hasta = $validateDate($hasta);
        if ($desde === false || $hasta === false) {
            return response()->json(['message' => 'Formato de fecha inválido. Use YYYY-MM-DD.'], 422);
        }

        $between = function ($col) use ($desde, $hasta) {
            return function ($query) use ($col, $desde, $hasta) {
                if ($desde && $hasta) {
                    $query->whereBetween($col, [$desde, $hasta]);
                } elseif ($desde) {
                    $query->whereDate($col, '>=', $desde);
                } elseif ($hasta) {
                    $query->whereDate($col, '<=', $hasta);
                }
            };
        };

        // 4) Consultas

        // ATENCIÓN (+ archivos) + registrado_por
        $atenciones = collect();
        if (!$seccion || $seccion === 'atencion') {
            $atenciones = Atencion::query()
                ->when($perfil === 'paciente', fn($qq) => $qq->where('paciente_id', $id))
                ->when($perfil === 'apoderado', fn($qq) => $qq->where('apoderado_id', $id))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('tipo_atencion', 'like', "%$q%")
                          ->orWhere('estado', 'like', "%$q%")
                          ->orWhere('observaciones', 'like', "%$q%");
                    });
                })
                ->when($desde || $hasta, $between('fecha_atencion'))
                ->with([
                    'archivos' => fn($sub) => $sub->orderBy('id', 'desc'),
                    // Precarga para “registrado_por”
                    'facilitadora.usuario.rol',
                ])
                ->orderByDesc('fecha_atencion')
                ->get()
                ->map(function ($a) {
                    $u   = optional(optional($a->facilitadora)->usuario);
                    $rol = optional($u->rol)->nombre;

                    return [
                        'id'               => $a->id,
                        'paciente_id'      => $a->paciente_id,
                        'apoderado_id'     => $a->apoderado_id,
                        'facilitadora_id'  => $a->facilitadora_id,
                        'fecha_atencion'   => $a->fecha_atencion,
                        'tipo_atencion'    => $a->tipo_atencion,
                        'duracion_minutos' => $a->duracion_minutos,
                        'estado'           => $a->estado,
                        'observaciones'    => $a->observaciones,
                        'registrado_por'   => [
                            'tipo'       => 'facilitadora',
                            'usuario_id' => $u?->id,
                            'nombre'     => $this->nombreUsuario($u),
                            'rol'        => $rol ?: '—',
                        ],
                        'archivos'         => $a->archivos->map(fn($x) => [
                            'id'              => $x->id,
                            'nombre_original' => $x->nombre_original,
                            'path'            => $x->path,
                            'mime_type'       => $x->mime_type,
                            'size_bytes'      => $x->size_bytes,
                            // Seguridad: no exponemos URL pública; descarga vía endpoint seguro
                        ])->values(),
                    ];
                });
        }

        // RECOMENDACIÓN (+ archivos) + registrado_por
        $recomendaciones = collect();
        if (!$seccion || $seccion === 'recomendacion') {
            $recomendaciones = Recomendacion::query()
                ->when($perfil === 'paciente', fn($qq) => $qq->where('paciente_id', $id))
                ->when($perfil === 'apoderado', fn($qq) => $qq->where('apoderado_id', $id))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('recomendacion', 'like', "%$q%")
                          ->orWhere('categoria', 'like', "%$q%")
                          ->orWhere('prioridad', 'like', "%$q%");
                    });
                })
                ->with([
                    'archivos' => fn($sub) => $sub->orderBy('id', 'desc'),
                    // Precarga para “registrado_por”
                    'mentora.usuario.rol',
                ])
                ->orderByDesc('id')
                ->get()
                ->map(function ($r) {
                    $u   = optional(optional($r->mentora)->usuario);
                    $rol = optional($u->rol)->nombre;

                    return [
                        'id'            => $r->id,
                        'paciente_id'   => $r->paciente_id,
                        'apoderado_id'  => $r->apoderado_id,
                        'mentora_id'    => $r->mentora_id,
                        'recomendacion' => $r->recomendacion,
                        'categoria'     => $r->categoria,
                        'prioridad'     => $r->prioridad,
                        'registrado_por'=> [
                            'tipo'       => 'mentora',
                            'usuario_id' => $u?->id,
                            'nombre'     => $this->nombreUsuario($u),
                            'rol'        => $rol ?: '—',
                        ],
                        'archivos'      => $r->archivos->map(fn($x) => [
                            'id'              => $x->id,
                            'nombre_original' => $x->nombre_original,
                            'path'            => $x->path,
                            'mime_type'       => $x->mime_type,
                            'size_bytes'      => $x->size_bytes,
                            // Seguridad: no exponemos URL pública; descarga vía endpoint seguro
                        ])->values(),
                    ];
                });
        }

        // TRATAMIENTO + registrado_por
        $tratamientos = collect();
        if (!$seccion || $seccion === 'tratamiento') {
            $tratamientos = Tratamiento::query()
                ->when($perfil === 'paciente', fn($qq) => $qq->where('paciente_id', $id))
                ->when($perfil === 'apoderado', fn($qq) => $qq->where('apoderado_id', $id))
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('diagnostico', 'like', "%$q%")
                          ->orWhere('objetivos', 'like', "%$q%")
                          ->orWhere('intervenciones', 'like', "%$q%")
                          ->orWhere('recomendaciones', 'like', "%$q%");
                    });
                })
                ->when($desde || $hasta, $between('fecha_inicio'))
                ->with(['facilitadora.usuario.rol'])
                ->orderByDesc('fecha_inicio')
                ->get([
                    'id',
                    'paciente_id',
                    'apoderado_id',
                    'facilitadora_id',
                    'fecha_inicio',
                    'diagnostico',
                    'objetivos',
                    'intervenciones',
                    'frecuencia',
                    'semanas',
                    'responsable_nombre',
                    'medicacion',
                    'prioridad',
                    'seguimiento',
                    'recomendaciones'
                ])
                ->map(function ($t) {
                    $u   = optional(optional($t->facilitadora)->usuario);
                    $rol = optional($u->rol)->nombre;

                    return [
                        'id'                 => $t->id,
                        'paciente_id'        => $t->paciente_id,
                        'apoderado_id'       => $t->apoderado_id,
                        'facilitadora_id'    => $t->facilitadora_id,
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
                        'registrado_por'     => [
                            'tipo'       => 'facilitadora',
                            'usuario_id' => $u?->id,
                            'nombre'     => $this->nombreUsuario($u),
                            'rol'        => $rol ?: '—',
                        ],
                    ];
                });
        }

        // TCA (solo paciente)
        $tca = null;
        if ((!$seccion || $seccion === 'tca') && $perfil === 'paciente') {
            $tca = TcaRespuesta::where('paciente_id', $id)
                ->when($q !== '', function ($qq) use ($q) {
                    $qq->where(function ($w) use ($q) {
                        $w->where('p1_como_te_sientes', 'like', "%$q%")
                          ->orWhere('p3_sueles_comer', 'like', "%$q%");
                    });
                })
                ->latest('id')
                ->first();
            if ($tca) {
                $tca = $tca->toArray();
            }
        }

        // 5) Respuesta
        return response()->json([
            'perfil'    => $perfil,
            'perfil_id' => $id,
            'filtros'   => [
                'seccion' => $seccion,
                'q'       => $q ?: null,
                'desde'   => $desde,
                'hasta'   => $hasta,
            ],
            'totales'   => [
                'atencion'       => $atenciones->count(),
                'recomendacion'  => $recomendaciones->count(),
                'tratamiento'    => $tratamientos->count(),
                'tca_respuestas' => $tca ? 1 : 0,
            ],
            'data' => [
                'atencion'       => $atenciones,
                'recomendacion'  => $recomendaciones,
                'tratamiento'    => $tratamientos,
                'tca_respuestas' => $tca,
            ],
        ], 200);
    }

    /**
     * GET /api/retroalimentacion/archivo/{tipo}/{archivoId}?inline=0|1
     * tipo: 'atencion' | 'recomendacion'
     * Autorización: pertenece al apoderado del token (directo o vía paciente)
     */
    public function descargarArchivo(Request $request, string $tipo, int $archivoId)
    {
        $user = $request->user();

        if (!in_array($tipo, ['atencion', 'recomendacion'], true)) {
            return response()->json(['message' => 'Tipo inválido'], 422);
        }

        $disk = Storage::disk('public');
        $inline = (bool) $request->boolean('inline', false);

        if ($tipo === 'atencion') {
            $archivo = \App\Models\AtencionArchivo::find($archivoId);
            if (!$archivo) {
                return response()->json(['message' => 'Archivo no encontrado'], 404);
            }

            $registro = Atencion::find($archivo->atencion_id);
            if (!$registro) {
                return response()->json(['message' => 'Registro no encontrado'], 404);
            }

            $apoderadoUserId = (int) optional($user->apoderado)->id;

            // Resolver apoderado del paciente SIN depender de relaciones Eloquent
            $pacienteApoId = null;
            if ($registro->paciente_id) {
                $pacienteApoId = (int) DB::table('paciente')
                    ->where('id', $registro->paciente_id)
                    ->value('apoderado_id');
            }

            $pertenece = $apoderadoUserId &&
                (
                    (int) $registro->apoderado_id === $apoderadoUserId
                    || ($pacienteApoId && $pacienteApoId === $apoderadoUserId)
                );

            if (!$pertenece) {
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
                    // filename* soporta UTF-8 según RFC 5987
                    'Content-Disposition' => "inline; filename*=UTF-8''" . rawurlencode($filename),
                ]);
            }

            return response()->download($fullPath, $filename, [
                'Content-Type' => $mime,
            ]);
        }

        // tipo === 'recomendacion'
        $archivo = \App\Models\RecomendacionArchivo::find($archivoId);
        if (!$archivo) {
            return response()->json(['message' => 'Archivo no encontrado'], 404);
        }

        $registro = Recomendacion::find($archivo->recomendacion_id);
        if (!$registro) {
            return response()->json(['message' => 'Registro no encontrado'], 404);
        }

        $apoderadoUserId = (int) optional($user->apoderado)->id;

        // Resolver apoderado del paciente SIN depender de relaciones Eloquent
        $pacienteApoId = null;
        if ($registro->paciente_id) {
            $pacienteApoId = (int) DB::table('paciente')
                ->where('id', $registro->paciente_id)
                ->value('apoderado_id');
        }

        $pertenece = $apoderadoUserId &&
            (
                (int) $registro->apoderado_id === $apoderadoUserId
                || ($pacienteApoId && $pacienteApoId === $apoderadoUserId)
            );

        if (!$pertenece) {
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

        return response()->download($fullPath, $filename, [
            'Content-Type' => $mime,
        ]);
    }

    /**helpers*/
    private function nombreUsuario($u): string
    {
        if (!$u) return '—';
        $parts = array_filter([
            $u->nombre ?? null,
            $u->ape_paterno ?? null,
            $u->ape_materno ?? null,
        ], fn($x) => $x !== null && $x !== '');
        if (!empty($parts)) return trim(implode(' ', $parts));
        if (!empty($u->name))  return $u->name;
        if (!empty($u->email)) return $u->email;
        return '—';
    }
}
