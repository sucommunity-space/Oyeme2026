<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Models\AsignacionStaff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class StaffController extends Controller
{
    // Categoría
    private const CATEGORIA_A_ROL = [
        'Médico'          => 'Médico',
        'Terapeuta'       => 'Terapeuta',
        'Nutricionista'   => 'Nutricionista',
        'Mentor Familiar' => 'Mentor Familiar',
        'Mentor de Pares' => 'Mentor de Pares',
    ];

    /**
     * Lista usuarios disponibles (activos) por categoría.
     */
    public function opciones()
    {
        $payload = [];
        foreach (self::CATEGORIA_A_ROL as $categoria => $rolNombre) {
            $payload[$categoria] = $this->listarPorRol($rolNombre);
        }
        return response()->json($payload, 200);
    }

    private function listarPorRol(string $rolNombre)
    {
        return DB::table('users as u')
            ->join('rol as r', 'r.id', '=', 'u.rol_id')
            ->where('r.nombre', $rolNombre)
            ->where('u.estado', 1)
            ->orderBy('u.nombre')
            ->select('u.id', 'u.nombre', 'u.ape_paterno', 'u.ape_materno', 'u.email', 'u.foto_perfil')
            ->get();
    }

    /**
     * Devuelve { categoria => users.id } para la familia (anclado a apoderado).
     */
    public function verAsignacion(Request $request)
    {
        $ctx = $this->resolverContexto($request);
        if (!$ctx['apoderado_id']) {
            return response()->json(['message' => 'No se encontró apoderado para este usuario.'], 404);
        }

        $rows = AsignacionStaff::where('apoderado_id', $ctx['apoderado_id'])->get();
        $map = [];
        foreach ($rows as $r) {
            $map[$r->categoria] = (int) $r->facilitadora_usuario_id;
        }
        return response()->json($map, 200);
    }

    /**
     * Regla: si el perfil activo es PACIENTE, debe existir TCA del paciente.
     */
    public function guardarAsignacion(Request $request)
    {
        $ctx = $this->resolverContexto($request);
        if (!$ctx['apoderado_id']) {
            return response()->json(['message' => 'No se encontró apoderado para este usuario.'], 404);
        }

        // Si el perfil activo es PACIENTE, debe tener TCA
        if ($ctx['contexto'] === 'PACIENTE') {
            if (!$ctx['paciente_id']) {
                return response()->json(['message' => 'Perfil PACIENTE inválido.'], 422);
            }
            $tieneTca = DB::table('tca_respuestas')
                ->where('paciente_id', $ctx['paciente_id'])
                ->exists();
            if (!$tieneTca) {
                return response()->json([
                    'message' => 'Debe completar el test psicológico (TCA) antes de seleccionar su staff.'
                ], 403);
            }
        }

        $data = $request->only(array_keys(self::CATEGORIA_A_ROL));
        // Validaciones rápidas de tipos
        foreach ($data as $categoria => $valor) {
            if ($valor !== null && $valor !== '' && !is_numeric($valor)) {
                return response()->json(['message' => "Valor inválido para {$categoria}"], 422);
            }
        }

        DB::transaction(function () use ($data, $ctx) {
            foreach ($data as $categoria => $usuarioId) {
                if ($usuarioId === null || $usuarioId === '') {
                    continue;
                }

                $usuarioId = (int) $usuarioId;

                // Validar que el users.id coincida con la categoría (rol + estado=1)
                $this->validarUsuarioCoincideConCategoria($usuarioId, $categoria);

                AsignacionStaff::updateOrCreate(
                    ['apoderado_id' => $ctx['apoderado_id'], 'categoria' => $categoria],
                    ['facilitadora_usuario_id' => $usuarioId]
                );
            }
        });

        return response()->json(['ok' => true], 200);
    }

    private function resolverContexto(Request $request): array
    {
        $userId = Auth::id();
        if (!$userId) {
            abort(401, 'No autenticado.');
        }

        $apoderado = DB::table('apoderado')->where('usuario_id', $userId)->first();
        if (!$apoderado) {
            return [
                'user_id'      => $userId,
                'apoderado_id' => null,
                'contexto'     => 'APODERADO',
                'paciente_id'  => null,
            ];
        }

        $perfilHeader = $request->header('Perfil-Activo');
        $perfilHeader = is_string($perfilHeader) ? trim($perfilHeader) : '';

        // Por defecto
        $contexto    = 'APODERADO';
        $pacienteId  = null;

        if ($perfilHeader !== '') {
            $lower = mb_strtolower($perfilHeader);

            if ($lower === 'apoderado') {
                $contexto = 'APODERADO';
            } else {
                if (str_contains($lower, 'paciente:')) {
                    $parts = explode(':', $perfilHeader, 2);
                    $pacienteId = isset($parts[1]) && is_numeric($parts[1]) ? (int)$parts[1] : null;
                } elseif (is_numeric($perfilHeader)) {
                    $pacienteId = (int) $perfilHeader;
                }

                if ($pacienteId) {
                    $pertenece = DB::table('paciente')
                        ->where('id', $pacienteId)
                        ->where('apoderado_id', $apoderado->id)
                        ->exists();

                    if (!$pertenece) {
                        abort(403, 'El paciente no pertenece a su familia.');
                    }

                    $contexto = 'PACIENTE';
                }
            }
        }
        return [
            'user_id'      => $userId,
            'apoderado_id' => (int) $apoderado->id,
            'contexto'     => $contexto,
            'paciente_id'  => $pacienteId,
        ];
    }


    /**
     * Valida que el users.id pertenezca al rol esperado por la categoría y esté activo.
     */
    private function validarUsuarioCoincideConCategoria(int $usuarioId, string $categoria): void
    {
        if (!isset(self::CATEGORIA_A_ROL[$categoria])) {
            abort(422, "Categoría inválida: {$categoria}");
        }
        $rolEsperado = self::CATEGORIA_A_ROL[$categoria];

        $existe = DB::table('users as u')
            ->join('rol as r', 'r.id', '=', 'u.rol_id')
            ->where('u.id', $usuarioId)
            ->where('u.estado', 1)
            ->where('r.nombre', $rolEsperado)
            ->exists();

        if (!$existe) {
            abort(422, "El usuario {$usuarioId} no corresponde a la categoría {$categoria}.");
        }
    }
}
