<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CitaAsistidaLookupController extends Controller
{
    /** Profesionales válidos para recibir citas */
    private array $allowedRoles = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares', 'Doctora'];

    /**
     * POST /api/citas/asistida/buscar
     */
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'num_documento' => 'required|string|min:8|max:20',
        ]);

        $doc = trim($data['num_documento']);

        // Detectar columna de documento en tablas
        $detCol = function (string $tabla): ?string {
            $schema = DB::getSchemaBuilder();
            if (!$schema->hasTable($tabla)) return null;
            foreach (['num_documento','numero_documento','dni','documento','doc'] as $c) {
                if ($schema->hasColumn($tabla, $c)) return $c;
            }
            return null;
        };

        $pacDocCol = $detCol('paciente');
        $apoDocCol = $detCol('apoderado');

        $pacRow = $pacDocCol ? DB::table('paciente')->where($pacDocCol, $doc)->first() : null;
        $apoRow = $apoDocCol ? DB::table('apoderado')->where($apoDocCol, $doc)->first() : null;

        if (!$pacRow && !$apoRow) {
            return response()->json(['message' => 'No se halló Paciente ni Apoderado con ese documento.'], 404);
        }

        // Resolver actor y vinculación
        $actorTipo      = null; // 'paciente'|'apoderado'
        $pacienteId     = null;
        $apoderadoId    = null;

        if ($pacRow) {
            $actorTipo   = 'paciente';
            $pacienteId  = (int) $pacRow->id;
            $apoderadoId = (int) ($pacRow->apoderado_id ?? 0);
            if ($apoderadoId <= 0 && $apoRow) {
                $apoderadoId = (int) $apoRow->id; // si coincide el dni con su apoderado
            }
        } else {
            $actorTipo   = 'apoderado';
            $apoderadoId = (int) $apoRow->id;
        }

        // Nombre legible (flexible)
        $nombreFlexible = function (?object $row, string $fallback = ''): string {
            if (!$row) return $fallback;
            $nombre = $row->nombre ?? $row->nombres ?? null;
            $apep   = $row->ape_paterno ?? $row->apellido_paterno ?? null;
            $apem   = $row->ape_materno ?? $row->apellido_materno ?? null;
            $out = trim(implode(' ', array_filter([$nombre, $apep, $apem])));
            if ($out !== '') return $out;
            if (!empty($row->name))  return trim((string) $row->name);
            if (!empty($row->email)) return (string) $row->email;
            return $fallback;
        };

        $titularNombre = '';
        if ($actorTipo === 'paciente') {
            $titularNombre = $nombreFlexible($pacRow, 'Paciente');
        } else {
            $titularNombre = $nombreFlexible($apoRow, '');
            if ($titularNombre === '' && $apoRow && !empty($apoRow->usuario_id)) {
                $u = DB::table('users')->where('id', $apoRow->usuario_id)->first();
                $titularNombre = $nombreFlexible($u, 'Apoderado');
            }
            if ($titularNombre === '') $titularNombre = 'Apoderado';
        }

        // Staff por apoderado_id (si el actor es paciente, usamos su apoderado)
        $apoRef = $apoderadoId ?: null;
        if (!$apoRef) {
            return response()->json([
                'actor_tipo'     => $actorTipo,
                'paciente_id'    => $pacienteId,
                'apoderado_id'   => null,
                'titular_nombre' => $titularNombre,
                'staff'          => [],
                'reason'         => 'sin_apoderado_asociado',
            ]);
        }

        // Profesionales del staff asignado a ese apoderado
        $staff = DB::table('asignacion_staff as s')
            ->join('users as u', 'u.id', '=', 's.facilitadora_usuario_id')
            ->leftJoin('rol as r', 'r.id', '=', 'u.rol_id')
            ->leftJoin('user_google_accounts as uga', 'uga.user_id', '=', 'u.id')
            ->where('s.apoderado_id', $apoRef)
            ->whereIn('r.nombre', $this->allowedRoles)
            ->select([
                'u.id as id',
                DB::raw('COALESCE(NULLIF(TRIM(CONCAT(u.nombre," ",u.ape_paterno," ",u.ape_materno)), ""), COALESCE(u.name, u.email)) as nombre'),
                'r.nombre as rol',
                DB::raw('CASE WHEN uga.refresh_token IS NOT NULL THEN 1 ELSE 0 END as google_connected'),
            ])
            ->orderBy('nombre')
            ->get()
            ->map(function ($row) {
                return [
                    'id'               => (int) $row->id,
                    'nombre'           => (string) $row->nombre,
                    'rol'              => (string) $row->rol,
                    'google_connected' => (bool) $row->google_connected,
                ];
            })
            ->values();

        return response()->json([
            'actor_tipo'     => $actorTipo,
            'paciente_id'    => $pacienteId,
            'apoderado_id'   => $apoderadoId,
            'titular_nombre' => $titularNombre,
            'staff'          => $staff,
        ], 200);
    }
}
