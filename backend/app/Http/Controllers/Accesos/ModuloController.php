<?php

namespace App\Http\Controllers\Accesos;

use App\Http\Controllers\Controller;
use App\Models\Modulo;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ModuloController extends Controller
{
    public function menuLateral(): JsonResponse
    {
        $usuario = Auth::user();

        if (!$usuario->estado) {
            $modulos = Modulo::select('id', 'nombre', 'icon')
                ->with(['submodulos' => function ($q) {
                    $q->select('id', 'id_modulo', 'nombre', 'icon', 'ruta')
                      ->orderBy('id');
                }])
                ->where('nombre', 'Módulo de invitado')
                ->orderBy('id')
                ->get();
        } else {
            // Rol por defecto: el rol real del usuario autenticado
            $rolId = $usuario->rol_id;

            // Header simple: puede venir "apoderado" o un id numérico de paciente
            $perfilActivo = request()->header('Perfil-Activo');
            $perfilActivo = is_string($perfilActivo) ? trim($perfilActivo) : '';

            // Sólo aplicamos esta lógica especial cuando el usuario REAL es Apoderado
            if ($usuario->rol?->nombre === 'Apoderado') {
                if ($perfilActivo === '') {
                    // Sin header -> se mantiene como apoderado (rol real)
                    $rolId = $usuario->rol_id;
                } else {
                    $lower = mb_strtolower($perfilActivo);

                    if ($lower === 'apoderado') {
                        // Literal "apoderado" -> permisos de apoderado
                        $rolId = $usuario->rol_id;
                    } elseif (ctype_digit($perfilActivo)) {
                        // Numérico: validar que el paciente pertenece a este apoderado
                        $paciente = DB::table('paciente')
                            ->where('id', (int) $perfilActivo)
                            ->where('apoderado_id', function ($q) use ($usuario) {
                                $q->select('id')
                                  ->from('apoderado')
                                  ->where('usuario_id', $usuario->id);
                            })
                            ->first();

                        if ($paciente) {
                            // Rol Paciente (ID=2 según tu mapeo)
                            $rolId = 2;
                        } else {
                            return response()->json(['error' => 'Perfil inválido'], 403);
                        }
                    } else {
                        // Cualquier otro valor no es válido
                        return response()->json(['error' => 'Perfil inválido'], 403);
                    }
                }
            }

            $submodulosPermitidos = DB::table('submodulo_rol')
                ->where('id_rol', $rolId)
                ->pluck('id_submodulo')
                ->toArray();

            $modulos = Modulo::select('id', 'nombre', 'icon')
                ->whereHas('submodulos', function ($q) use ($submodulosPermitidos) {
                    $q->whereIn('id', $submodulosPermitidos);
                })
                ->with(['submodulos' => function ($q) use ($submodulosPermitidos) {
                    $q->select('id', 'id_modulo', 'nombre', 'icon', 'ruta')
                      ->whereIn('id', $submodulosPermitidos)
                      ->orderBy('id');
                }])
                ->orderBy('id')
                ->get();
        }

        $menu = $modulos->map(function ($modulo) {
            return [
                'id'         => $modulo->id,
                'nombre'     => $modulo->nombre,
                'icon'       => $modulo->icon,
                'submodulos' => $modulo->submodulos->map(function ($sub) {
                    return [
                        'id'        => $sub->id,
                        'modulo_id' => $sub->id_modulo,
                        'nombre'    => $sub->nombre,
                        'icon'      => $sub->icon,
                        'ruta'      => $sub->ruta,
                    ];
                })->values(),
            ];
        })->values();

        return response()->json($menu, 200);
    }
}
