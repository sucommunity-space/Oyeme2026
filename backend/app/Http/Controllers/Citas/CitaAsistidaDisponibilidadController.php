<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CitaAsistidaDisponibilidadController extends Controller
{
    /** Profesionales autorizados para ofrecer agenda */
    private array $allowedRoles = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares', 'Doctora'];

    /**
     * POST /api/citas/asistida/disponibilidad
     * Valida por DNI (paciente/apoderado), comprueba staff y reusa DisponibilidadController.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $auth = $request->user();

        //Validación mínima
        $payload = $request->validate([
            'num_documento'  => 'required|string|min:8|max:20',
            'profesional_id' => 'nullable|integer',
            'staff_id'       => 'nullable|integer',
            'tz'             => 'sometimes|string',
            'dias'           => 'sometimes|integer|min:1|max:60',
            'slot'           => 'sometimes|integer|min:10|max:240',
            'start'          => 'sometimes|string',
            'end'            => 'sometimes|string',
        ]);

        $profesionalId = (int) ($request->input('profesional_id') ?: $request->input('staff_id'));
        if ($profesionalId <= 0) {
            return response()->json(['message' => 'Falta profesional_id (o staff_id).'], 422);
        }

        //Verificar que el profesional tiene rol permitido
        $rolNombre = DB::table('rol')
            ->join('users', 'users.rol_id', '=', 'rol.id')
            ->where('users.id', $profesionalId)
            ->value('rol.nombre');

        if (!in_array((string)$rolNombre, $this->allowedRoles, true)) {
            return response()->json(['message' => 'El profesional seleccionado no puede ofrecer agenda.'], 422);
        }

        //Resolver titular por DNI (paciente/apoderado) y su apoderado para staff
        $doc = trim((string) $request->input('num_documento'));

        $detCol = function (string $tabla): ?string {
            $schema = DB::getSchemaBuilder();
            if (!$schema->hasTable($tabla)) return null;
            foreach (['num_documento', 'numero_documento', 'dni', 'documento', 'doc'] as $c) {
                if ($schema->hasColumn($tabla, $c)) return $c;
            }
            return null;
        };

        $pacDocCol = $detCol('paciente');
        $apoDocCol = $detCol('apoderado');

        $pac = $pacDocCol ? DB::table('paciente')->where($pacDocCol, $doc)->first() : null;
        $apo = $apoDocCol ? DB::table('apoderado')->where($apoDocCol, $doc)->first() : null;

        if (!$pac && !$apo) {
            return response()->json(['message' => 'No se encontró Paciente ni Apoderado con ese documento.'], 404);
        }

        $apoderadoId = null;
        if ($pac) {
            $apoderadoId = (int) ($pac->apoderado_id ?? 0);
            if ($apoderadoId <= 0 && $apo) {
                $apoderadoId = (int) $apo->id; // si coincide por documento
            }
        } else {
            $apoderadoId = (int) $apo->id;
        }

        if ($apoderadoId <= 0) {
            return response()->json([
                'slots'  => [],
                'reason' => 'sin_apoderado_asociado',
            ], 200);
        }

        //Validar que el profesional está en el staff del apoderado
        $enStaff = DB::table('asignacion_staff')
            ->where('apoderado_id', $apoderadoId)
            ->where('facilitadora_usuario_id', $profesionalId)
            ->exists();

        if (!$enStaff) {
            return response()->json(['slots' => [], 'reason' => 'profesional_fuera_de_staff'], 403);
        }

        //Delegar a DisponibilidadController
        $params = [
            'tz'   => $request->input('tz', 'America/Lima'),
            'dias' => (int) $request->input('dias', 14),
            'slot' => (int) $request->input('slot', 30),
        ];
        if ($request->filled('start')) $params['start'] = $request->input('start');
        if ($request->filled('end'))   $params['end']   = $request->input('end');

        // Creamos un sub-request “limpio” con esos parámetros
        $sub = Request::create(
            uri: '/api/citas/disponibilidad/' . $profesionalId,
            method: 'GET',
            parameters: $params
        );
        // Clonamos user/autenticación al sub-request
        $sub->setUserResolver(function () use ($auth) {
            return $auth;
        });

        // Obtenemos el modelo User a partir del ID (route model binding manual)
        $profesional = User::find($profesionalId);
        if (!$profesional) {
            return response()->json(['message' => 'Profesional no encontrado.'], 404);
        }

        // Instanciamos el controlador existente e invocamos
        $disp = app(\App\Http\Controllers\Citas\DisponibilidadController::class);
        /** @var \Illuminate\Http\JsonResponse $resp */
        $resp = $disp($sub, $profesional);
        return $resp;
    }
}
