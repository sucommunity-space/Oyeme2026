<?php

namespace App\Http\Controllers\Atencion;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

// Modelos
use App\Models\Paciente;
use App\Models\Apoderado;
use App\Models\AsignacionStaff;
use App\Models\TcaRespuesta;

class PacientesController extends Controller
{
    /**
     * GET /api/staff/pacientes
     *
     * Lista los pacientes que el USUARIO autenticado (staff) puede ver,
     * en función de sus asignaciones en asignacion_staff.facilitadora_usuario_id.
     *
     * Query params opcionales:
     * - q:     búsqueda por nombre/apellidos, email o teléfono del paciente
     */
    public function index(Request $request)
    {
        $auth = $request->user();

        // Verificación de rol profesional
        $rolNombre = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $rolesProfesionales = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares'];
        if (!in_array($rolNombre, $rolesProfesionales, true)) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Apoderados que tienen asignado al usuario autenticado como staff (cualquier categoría)
        $apoderadoIds = DB::table('asignacion_staff')
            ->where('facilitadora_usuario_id', $auth->id)
            ->pluck('apoderado_id')
            ->unique()
            ->values();

        if ($apoderadoIds->isEmpty()) {
            return response()->json([
                'total' => 0,
                'items' => [],
            ]);
        }

        $q = trim((string) $request->query('q', ''));

        // Pacientes de esos apoderados
        $pacientes = DB::table('paciente')
            ->whereIn('apoderado_id', $apoderadoIds)
            ->when($q !== '', function ($qq) use ($q) {
                $qq->where(function ($w) use ($q) {
                    $w->where('nombre', 'like', "%$q%")
                        ->orWhere('apellido_paterno', 'like', "%$q%")
                        ->orWhere('apellido_materno', 'like', "%$q%")
                        ->orWhere('email', 'like', "%$q%")
                        ->orWhere('telefono', 'like', "%$q%");
                });
            })
            ->orderBy('nombre')
            ->orderBy('apellido_paterno')
            ->get([
                'id',
                'apoderado_id',
                'nombre',
                'apellido_paterno',
                'apellido_materno',
                'fecha_nacimiento',
                'telefono',
                'email',
                'diagnostico_tca',
                'estado_actual',
                'created_at',
            ]);

        if ($pacientes->isEmpty()) {
            return response()->json([
                'total' => 0,
                'items' => [],
            ]);
        }

        $pacienteIds = $pacientes->pluck('id')->unique()->values();

        // Map de apoderado -> usuario (para nombre del apoderado)
        $apoRows = DB::table('apoderado')
            ->whereIn('id', $pacientes->pluck('apoderado_id')->unique()->values())
            ->get(['id', 'usuario_id'])
            ->keyBy('id');

        $apoUserMap = collect();
        $apoUserIds = $apoRows->pluck('usuario_id')->filter()->unique()->values();
        if ($apoUserIds->isNotEmpty()) {
            $apoUserMap = DB::table('users')
                ->whereIn('id', $apoUserIds)
                ->get(['id', 'nombre', 'ape_paterno', 'ape_materno'])
                ->keyBy('id');
        }

        // Último TCA por paciente (id)
        $lastTcaIds = DB::table('tca_respuestas')
            ->select('paciente_id', DB::raw('MAX(id) as last_id'))
            ->whereIn('paciente_id', $pacienteIds)
            ->groupBy('paciente_id')
            ->pluck('last_id', 'paciente_id');

        // Cargar esos TCAs
        $tcaMap = collect();
        if ($lastTcaIds->isNotEmpty()) {
            $tcas = DB::table('tca_respuestas')
                ->whereIn('id', $lastTcaIds->values())
                ->get([
                    'id',
                    'paciente_id',
                    'p1_como_te_sientes',
                    'p3_sueles_comer',
                    'p14_estado_animo_comida',
                    'created_at',
                ]);
            $tcaMap = $tcas->keyBy('paciente_id');
        }

        $items = $pacientes->map(function ($p) use ($apoRows, $apoUserMap, $tcaMap) {
            $apoRow = $apoRows->get($p->apoderado_id);
            $apoUser = $apoRow ? $apoUserMap->get($apoRow->usuario_id) : null;
            $apoNombre = $apoUser
                ? trim(($apoUser->nombre ?? '') . ' ' . ($apoUser->ape_paterno ?? '') . ' ' . ($apoUser->ape_materno ?? ''))
                : 'Apoderado ' . $p->apoderado_id;

            $nombreCompleto = trim("{$p->nombre} {$p->apellido_paterno} {$p->apellido_materno}");
            $tca = $tcaMap->get($p->id);

            return [
                'id'               => $p->id,
                'nombre'           => $nombreCompleto,
                'fecha_nacimiento' => $p->fecha_nacimiento,
                'telefono'         => $p->telefono,
                'email'            => $p->email,
                'diagnostico_tca'  => $p->diagnostico_tca,
                'estado_actual'    => $p->estado_actual,
                'apoderado'        => [
                    'id'     => $p->apoderado_id,
                    'nombre' => $apoNombre,
                ],
                'tca' => $tca ? [
                    'id'                   => $tca->id,
                    'resumen'              => [
                        'p1_como_te_sientes'     => $tca->p1_como_te_sientes,
                        'p3_sueles_comer'        => $tca->p3_sueles_comer,
                        'p14_estado_animo_comida' => $tca->p14_estado_animo_comida,
                    ],
                    'created_at'           => $tca->created_at,
                ] : null,
            ];
        })->values();

        return response()->json([
            'total' => $items->count(),
            'items' => $items,
        ]);
    }

    /**
     * GET /api/staff/pacientes/{id}
     *
     * Devuelve detalles completos del paciente (para el modal),
     * siempre y cuando pertenezca a un apoderado asignado a este staff.
     */
    public function show(Request $request, int $id)
    {
        $auth = $request->user();

        $rolNombre = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $rolesProfesionales = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares'];
        if (!in_array($rolNombre, $rolesProfesionales, true)) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $paciente = Paciente::find($id);
        if (!$paciente) {
            return response()->json(['message' => 'Paciente no encontrado'], 404);
        }

        // ¿El apoderado del paciente tiene asignado a este usuario?
        $asignado = AsignacionStaff::where('facilitadora_usuario_id', $auth->id)
            ->where('apoderado_id', $paciente->apoderado_id)
            ->exists();

        if (!$asignado) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Nombre del apoderado (desde users)
        $apo = Apoderado::find($paciente->apoderado_id);
        $apoNombre = 'Apoderado ' . $paciente->apoderado_id;
        if ($apo && $apo->usuario_id) {
            $u = DB::table('users')->where('id', $apo->usuario_id)->first(['nombre', 'ape_paterno', 'ape_materno']);
            if ($u) {
                $apoNombre = trim(($u->nombre ?? '') . ' ' . ($u->ape_paterno ?? '') . ' ' . ($u->ape_materno ?? ''));
            }
        }

        // Respuesta con las secciones que necesitas para el modal
        return response()->json([
            'id'                   => $paciente->id,
            'apoderado'            => ['id' => $paciente->apoderado_id, 'nombre' => $apoNombre],
            // Información básica
            'nombre'               => $paciente->nombre,
            'apellido_paterno'     => $paciente->apellido_paterno,
            'apellido_materno'     => $paciente->apellido_materno,
            'fecha_nacimiento'     => $paciente->fecha_nacimiento,
            'tipo_documento'       => $paciente->tipo_documento,
            'num_documento'        => $paciente->num_documento,

            // Contacto
            'email'                => $paciente->email,
            'telefono'             => $paciente->telefono,
            'preferencia_contacto' => $paciente->preferencia_contacto,
            'idiomas_preferidos'   => $paciente->idiomas_preferidos,

            // Ubicación
            'pais'                 => $paciente->pais,
            'region'               => $paciente->region,
            'provincia'            => $paciente->provincia,
            'distrito'             => $paciente->distrito,
            'direccion'            => $paciente->direccion,

            // Educación
            'colegio'              => $paciente->colegio,
            'anio_escolar'         => $paciente->anio_escolar,

            // Preferencias
            'franja_horaria_disponible' => $paciente->franja_horaria_disponible,
            'modalidad_atencion'        => $paciente->modalidad_atencion,
            'dispositivos_conectividad' => $paciente->dispositivos_conectividad,
            'preferencia_profesional'   => $paciente->preferencia_profesional,

            // Bienestar / Salud
            'objetivos_personales' => $paciente->objetivos_personales,
            'diagnostico_tca'      => $paciente->diagnostico_tca,
            'fecha_diagnostico'    => $paciente->fecha_diagnostico,
            'estado_actual'        => $paciente->estado_actual,
            'profesionales_actuales' => $paciente->profesionales_actuales,
            'tratamientos_previos' => $paciente->tratamientos_previos,
            'medicacion_actual'    => $paciente->medicacion_actual,
            'comorbilidades'       => $paciente->comorbilidades,
            'alergias'             => $paciente->alergias,
            'situaciones_riesgo'   => $paciente->situaciones_riesgo,
            'observaciones_salud'  => $paciente->observaciones_salud,

            // Consentimientos
            'consentimiento_adolescente'   => $paciente->consentimiento_adolescente,
            'autorizacion_compartir_info'  => $paciente->autorizacion_compartir_info,
        ]);
    }

    /**
     * GET /api/staff/pacientes/{id}/tca
     *
     * Devuelve el último TCA del paciente (para el modal de "Ver Test"),
     * con autorización por asignación del apoderado al staff.
     */
    public function ultimoTca(Request $request, int $pacienteId)
    {
        $user = $request->user();

        // 1) Existe el paciente
        $paciente = Paciente::find($pacienteId);
        if (!$paciente) {
            return response()->json(['message' => 'Paciente no encontrado'], 404);
        }

        // 2) Autorización: ¿este staff está asignado al apoderado del paciente?
        $asignado = DB::table('paciente as p')
            ->join('apoderado as a', 'a.id', '=', 'p.apoderado_id')
            ->join('asignacion_staff as s', 's.apoderado_id', '=', 'a.id')
            ->where('p.id', $pacienteId)
            ->where('s.facilitadora_usuario_id', $user->id)
            ->exists();

        if (!$asignado) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // 3) Último TCA
        $tca = TcaRespuesta::where('paciente_id', $pacienteId)
            ->orderByDesc('id')
            ->first();

        if (!$tca) {
            return response()->json([
                'paciente_id' => $pacienteId,
                'fecha'       => null,
                'respuesta'   => null,
            ], 200);
        }

        // Campos del test (p1..p20)
        $campos = [
            'p1_como_te_sientes',
            'p2_evitas_comidas',
            'p2_cuales_evitas',
            'p3_sueles_comer',
            'p4_culpa_despues_comer',
            'p5_espejo',
            'p6_comparacion_chicas',
            'p7_cambiar_algo',
            'p7_que_cambiarias',
            'p8_parte_favorita',
            'p9_veces_comes',
            'p10_ejercicio_compensar',
            'p11_horarios_comida',
            'p12_saltar_comidas',
            'p13_estado_animo',
            'p14_estado_animo_comida',
            'p15_presion_familiar',
            'p16_tranquilidad_felicidad',
            'p17_con_quien_hablas',
            'p18_familia_entendimiento',
            'p19_amigos_entendimiento',
            'p20_quiere_apoyo',
        ];

        $respuesta = [];
        foreach ($campos as $c) {
            $respuesta[$c] = $tca->{$c};
        }

        return response()->json([
            'paciente_id' => $pacienteId,
            'fecha'       => optional($tca->created_at)->toDateString(),
            'respuesta'   => $respuesta,
        ], 200);
    }
}
