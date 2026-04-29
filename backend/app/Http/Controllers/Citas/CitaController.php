<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Citas\StoreCitaRequest;
use App\Models\Cita;
use App\Services\GoogleCalendarService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;

class CitaController extends Controller
{
    // Profesionales autorizados para recibir citas
    private array $allowedRoles = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares'];

    /* Helpers de nombre (tolerantes a columnas) */

    /*Construye un nombre legible usando las columnas que existan.*/
    private function nombreFlexible(?object $row, string $fallback = ''): string
    {
        if (!$row) return $fallback;

        $nombre = $row->nombre ?? $row->nombres ?? null;
        $apep   = $row->ape_paterno ?? $row->apellido_paterno ?? null;
        $apem   = $row->ape_materno ?? $row->apellido_materno ?? null;

        $out = trim(implode(' ', array_filter([$nombre, $apep, $apem])));
        if ($out !== '') return $out;

        if (!empty($row->name))  return trim((string) $row->name);
        if (!empty($row->email)) return (string) $row->email;

        return $fallback;
    }

    /*Nombre del apoderado: primero desde tabla apoderado; si está vacío, desde users. */
    private function nombreApoderadoPorId(int $apoderadoId, ?int $usuarioId = null): string
    {
        $apo = DB::table('apoderado')->where('id', $apoderadoId)->first();
        $nom = $this->nombreFlexible($apo, '');
        if ($nom !== '') return $nom;

        if ($usuarioId) {
            $u = DB::table('users')->where('id', $usuarioId)->first();
            $nom = $this->nombreFlexible($u, '');
            if ($nom !== '') return $nom;
        }
        return 'Apoderado';
    }

    private function nombreProfesionalPorId(int $userId): string
    {
        $u = DB::table('users')->where('id', $userId)->first();
        return $this->nombreFlexible($u, 'Profesional');
    }

    private function nombrePacientePorId(int $pacienteId): string
    {
        $p = DB::table('paciente')->where('id', $pacienteId)->first();
        $nom = $this->nombreFlexible($p, '');
        return $nom !== '' ? $nom : ('Paciente ' . $pacienteId);
    }

    public function store(StoreCitaRequest $request)
    {
        $auth = $request->user();

        // Alias del front
        if (!$request->filled('profesional_id') && $request->filled('staff_id')) {
            $request->merge(['profesional_id' => (int) $request->input('staff_id')]);
        }
        if (!$request->filled('paciente_id') && $request->filled('pacienteId')) {
            $request->merge(['paciente_id' => (int) $request->input('pacienteId')]);
        }
        if (!$request->filled('hora_inicio') && $request->filled('hora')) {
            $request->merge(['hora_inicio' => (string) $request->input('hora')]);
        }
        if (!$request->filled('slot_minutos') && $request->filled('slotMinutos')) {
            $request->merge(['slot_minutos' => (int) $request->input('slotMinutos')]);
        }
        if (!$request->filled('correo_contacto') && $request->filled('correoContacto')) {
            $request->merge(['correo_contacto' => (string) $request->input('correoContacto')]);
        }
        if (!$request->filled('invitados_extra') && $request->filled('invitadosExtra')) {
            $request->merge(['invitados_extra' => $request->input('invitadosExtra')]);
        }

        // Derivar actor desde header Perfil-Activo si no viene
        $perfil    = trim((string) $request->header('Perfil-Activo', ''));
        $actorTipo = $request->input('actor_tipo'); // 'apoderado' | 'paciente'
        if (!$actorTipo) {
            if ($perfil === 'apoderado') {
                $actorTipo = 'apoderado';
            } elseif (str_starts_with($perfil, 'paciente:')) {
                $actorTipo = 'paciente';
                $idFromHeader = (int) substr($perfil, strlen('paciente:'));
                if ($idFromHeader > 0 && !$request->filled('paciente_id')) {
                    $request->merge(['paciente_id' => $idFromHeader]);
                }
            } elseif (ctype_digit($perfil)) {
                $actorTipo = 'paciente';
                if (!$request->filled('paciente_id')) {
                    $request->merge(['paciente_id' => (int) $perfil]);
                }
            }
        }
        if (!in_array($actorTipo, ['apoderado', 'paciente'], true)) {
            return response()->json(['message' => 'actor_tipo inválido. Use "apoderado" o "paciente".'], 422);
        }

        // Normalizadas
        $profesionalId = (int) ($request->input('profesional_id') ?: $request->input('staff_id'));
        $tz            = (string) $request->input('tz', 'America/Lima');
        $motivo        = (string) ($request->input('motivo') ?? '');
        $slotMin       = (int) ($request->input('slot_minutos') ?: 30);

        //Profesional con rol permitido
        $rolNombre = DB::table('rol')
            ->join('users', 'users.rol_id', '=', 'rol.id')
            ->where('users.id', $profesionalId)
            ->value('rol.nombre');
        if (!in_array($rolNombre, $this->allowedRoles, true)) {
            return response()->json(['message' => 'El profesional seleccionado no puede recibir citas.'], 422);
        }

        //Resolver contexto y validar staff
        $apoderadoIdCita = null;
        $pacienteIdCita  = null;
        $titularNom      = '';

        if ($actorTipo === 'apoderado') {
            $apoderadoIdCita = (int) DB::table('apoderado')->where('usuario_id', $auth->id)->value('id');
            if (!$apoderadoIdCita) {
                return response()->json(['message' => 'Apoderado no válido.'], 422);
            }

            $titularNom = $this->nombreApoderadoPorId($apoderadoIdCita, $auth->id);

            $enStaff = DB::table('asignacion_staff')
                ->where('apoderado_id', $apoderadoIdCita)
                ->where('facilitadora_usuario_id', $profesionalId)
                ->exists();
            if (!$enStaff) {
                return response()->json(['message' => 'El profesional seleccionado no está en el staff asignado del apoderado.'], 422);
            }
        } else {
            $pacienteIdCita = (int) $request->input('paciente_id');
            if (!$pacienteIdCita) {
                return response()->json(['message' => 'Falta paciente_id.'], 422);
            }

            $titularNom = $this->nombrePacientePorId($pacienteIdCita);

            $apoderadoIdDelPaciente = (int) DB::table('paciente')->where('id', $pacienteIdCita)->value('apoderado_id');
            if ($apoderadoIdDelPaciente <= 0) {
                return response()->json(['message' => 'Paciente sin apoderado asociado.'], 422);
            }

            $enStaff = DB::table('asignacion_staff')
                ->where('apoderado_id', $apoderadoIdDelPaciente)
                ->where('facilitadora_usuario_id', $profesionalId)
                ->exists();
            if (!$enStaff) {
                return response()->json(['message' => 'El profesional seleccionado no está en el staff asignado del paciente.'], 422);
            }
        }

        //Ventana de la cita
        try {
            if ($request->filled('start')) {
                $inicio = Carbon::parse((string) $request->input('start'))->setTimezone($tz);
                $fin    = $request->filled('end')
                    ? Carbon::parse((string) $request->input('end'))->setTimezone($tz)
                    : (clone $inicio)->addMinutes($slotMin);
            } else {
                $fecha      = (string) $request->input('fecha');
                $horaInicio = (string) ($request->input('hora_inicio') ?? $request->input('hora'));
                if (!$fecha || !$horaInicio) {
                    return response()->json(['message' => 'Faltan fecha u hora.'], 422);
                }
                $inicio = Carbon::createFromFormat('Y-m-d H:i', "{$fecha} {$horaInicio}", $tz);
                $fin    = (clone $inicio)->addMinutes($slotMin);
            }
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Fecha u hora inválida.'], 422);
        }
        if ($inicio->lt(now($tz)->addDay())) { // ≥24h
            return response()->json(['message' => 'Las citas deben agendarse con 24 horas de anticipación.'], 422);
        }

        //Evitar doble reserva
        $fecha      = $inicio->format('Y-m-d');
        $horaInicio = $inicio->format('H:i:s');

        $solape = Cita::where('profesional_id', $profesionalId)
            ->where('fecha', $fecha)
            ->where(function ($q) use ($horaInicio, $fin) {
                $hFin = $fin->format('H:i:s');
                $q->where(function ($w) use ($horaInicio, $hFin) {
                    $w->where('hora_inicio', '<', $hFin)
                        ->where('hora_fin',    '>', $horaInicio);
                });
            })
            ->where('estado', 'programada')
            ->exists();
        if ($solape) {
            return response()->json(['message' => 'Ese horario ya no está disponible.'], 409);
        }

        // Attendees
        $correoContacto = strtolower(trim((string) ($request->input('correo_contacto') ?: $auth->email)));
        $extrasInput    = $request->input('invitados_extra', []);
        $extrasArr      = is_string($extrasInput)
            ? array_map('trim', array_filter(explode(',', $extrasInput)))
            : (is_array($extrasInput) ? $extrasInput : []);
        $extras = collect($extrasArr)
            ->map(fn($e) => strtolower(trim((string) $e)))
            ->filter(fn($e) => filter_var($e, FILTER_VALIDATE_EMAIL))
            ->values()
            ->all();
        $attendees = array_values(array_unique(array_merge([$correoContacto], $extras)));

        //Texto del evento
        $proNom     = $this->nombreProfesionalPorId($profesionalId);
        $startHuman = $inicio->copy()->setTimezone($tz)->format('Y-m-d H:i');

        if ($actorTipo === 'paciente') {
            $summary = "Cita OYEME — {$titularNom} con {$proNom}";
            $description =
                "El/la paciente {$titularNom} ha agendado una cita con {$proNom} para el día {$startHuman} ({$tz})."
                . ($motivo ? "\n\nMotivo: {$motivo}" : "")
                . "\n\nEste evento incluye el enlace de Google Meet. Por favor, conéctate unos minutos antes.";
        } else {
            $summary = "Cita OYEME — {$titularNom} (Apoderado) con {$proNom}";
            $description =
                "El apoderado {$titularNom} ha agendado una cita con {$proNom} para el día {$startHuman} ({$tz})."
                . ($motivo ? "\n\nMotivo: {$motivo}" : "")
                . "\n\nEste evento incluye el enlace de Google Meet. Por favor, conéctate unos minutos antes.";
        }

        //Calendar destino y crear en Google
        $calendarId = GoogleCalendarService::calendarIdForUser($profesionalId);

        $svc = new GoogleCalendarService();
        $google = $svc->createEventForUser(
            profesionalUserId: $profesionalId,
            summary: $summary,
            description: $description,
            startIso: $inicio->format(DATE_ATOM),
            endIso: $fin->format(DATE_ATOM),
            tz: $tz,
            attendeesEmails: $attendees,
            calendarId: $calendarId
        );
        if (!($google['ok'] ?? false)) {
            return response()->json([
                'message' => 'No se pudo crear el evento en Google Calendar.',
                'reason'  => $google['reason'] ?? 'desconocido',
                'error'   => $google['error'] ?? null,
            ], 502);
        }

        // Autoría
        $agendadoPor            = $actorTipo;
        $agendadoPorNombre      = $titularNom;
        $agendadoPorPacienteId  = $actorTipo === 'paciente' ? $pacienteIdCita : null;

        //Guardar
        $cita = Cita::create([
            'apoderado_id'    => $apoderadoIdCita,
            'paciente_id'     => $pacienteIdCita,
            'profesional_id'  => $profesionalId,
            'fecha'           => $fecha,
            'hora_inicio'     => $horaInicio,
            'hora_fin'        => $fin->format('H:i:s'),
            'tz'              => $tz,
            'motivo'          => $motivo,
            'estado'          => 'programada',
            'google_event_id' => $google['event_id'] ?? null,
            'meet_link'       => $google['meet_link'] ?? null,
            'calendar_id'     => $google['calendar_id'] ?? $calendarId,

            // Autoría
            'agendado_por'             => $agendadoPor,
            'agendado_por_usuario_id'  => $auth->id,
            'agendado_por_paciente_id' => $agendadoPorPacienteId,
            'agendado_por_nombre'      => $agendadoPorNombre,
        ]);

        // Asistentes
        try {
            $rows = [];
            $now  = now();
            foreach ($attendees as $email) {
                $rows[] = [
                    'cita_id'               => $cita->id,
                    'tipo'                  => ($email === $correoContacto) ? 'apoderado' : 'extra',
                    'nombre'                => null,
                    'email'                 => $email,
                    'es_contacto_principal' => $email === $correoContacto,
                    'google_response'       => null,
                    'invited_at'            => $now,
                    'created_at'            => $now,
                    'updated_at'            => $now,
                ];
            }
            DB::table('cita_asistente')->insert($rows);
        } catch (\Throwable $e) { /* opcional */
        }

        return response()->json([
            'message'        => 'Cita creada',
            'cita_id'        => $cita->id,
            'meet_link'      => $cita->meet_link,
            'google_event'   => $cita->google_event_id,
            'profesional_id' => $profesionalId,
            'apoderado_id'   => $apoderadoIdCita,
            'paciente_id'    => $pacienteIdCita,
            'start'          => $inicio->toIso8601String(),
            'end'            => $fin->toIso8601String(),
            'attendees'      => $google['attendees'] ?? $attendees,

            // Autoría en la respuesta
            'agendado_por'             => $agendadoPor,
            'agendado_por_nombre'      => $agendadoPorNombre,
            'agendado_por_paciente_id' => $agendadoPorPacienteId,
        ], 201);
    }

    /*INDEX*/

    public function index(Request $request)
    {
        $user = $request->user();
        $rolNombre = DB::table('rol')->where('id', $user->rol_id)->value('nombre');

        $q = DB::table('cita as c')
            ->select(
                'c.id',
                'c.apoderado_id',
                'c.paciente_id',
                'c.profesional_id',
                'c.fecha',
                'c.hora_inicio',
                'c.hora_fin',
                'c.tz',
                'c.motivo',
                'c.estado',
                'c.google_event_id',
                'c.meet_link',
                'c.calendar_id',
                'c.created_at',
                'c.updated_at',
                // autoría
                'c.agendado_por',
                'c.agendado_por_usuario_id',
                'c.agendado_por_paciente_id',
                'c.agendado_por_nombre'
            );

        $profRoles = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares'];

        $staff = DB::table('users as u')
            ->join('rol as r', 'r.id', '=', 'u.rol_id')
            ->whereIn('r.nombre', $this->allowedRoles)
            ->select(
                'u.id',
                DB::raw("COALESCE(
            NULLIF(TRIM(CONCAT(u.nombre,' ',u.ape_paterno,' ',u.ape_materno)), ''),
            NULLIF(u.name, ''),
            u.email
        ) as label"),
                'r.nombre as rol'
            )
            ->orderBy('label')
            ->get();


        if (in_array($rolNombre, $profRoles, true)) {
            $q->where('c.profesional_id', $user->id);
        } elseif ($rolNombre === 'Apoderado') {
            $apoderadoId = (int) DB::table('apoderado')->where('usuario_id', $user->id)->value('id');
            if (!$apoderadoId) {
                return response()->json(['programadas' => [], 'realizadas' => [], 'canceladas' => [], 'no_asistio' => []], 200);
            }

            $paHeader = (string) $request->header('Perfil-Activo', '');
            if ($paHeader === 'apoderado') {
                $q->where('c.apoderado_id', $apoderadoId);
            } else {
                $pacienteActivo = null;
                if (str_starts_with($paHeader, 'paciente:')) {
                    $pacienteActivo = (int) substr($paHeader, strlen('paciente:'));
                } elseif (ctype_digit($paHeader)) {
                    $pacienteActivo = (int) $paHeader;
                } elseif ($request->query('paciente_id')) {
                    $pacienteActivo = (int) $request->query('paciente_id');
                }

                if ($pacienteActivo) {
                    $q->where('c.paciente_id', $pacienteActivo);
                } else {
                    $q->whereRaw('1=0');
                }
            }
        } else {
            return response()->json(['programadas' => [], 'realizadas' => [], 'canceladas' => [], 'no_asistio' => []], 200);
        }

        $rows = $q->orderBy('c.fecha', 'desc')->orderBy('c.hora_inicio', 'desc')->get();

        // Precargas flexibles
        $profIds = $rows->pluck('profesional_id')->unique()->values();
        $pacIds  = $rows->pluck('paciente_id')->filter()->unique()->values();
        $apoIds  = $rows->pluck('apoderado_id')->filter()->unique()->values();

        $profMap = $profIds->isNotEmpty() ? DB::table('users')->whereIn('id', $profIds)->get()->keyBy('id') : collect();
        $pacMap  = $pacIds->isNotEmpty()  ? DB::table('paciente')->whereIn('id', $pacIds)->get()->keyBy('id') : collect();
        $apoMap  = $apoIds->isNotEmpty()  ? DB::table('apoderado')->whereIn('id', $apoIds)->get()->keyBy('id') : collect();

        // usuarios de apoderados
        $apoUserIds = $apoMap->pluck('usuario_id')->filter()->unique()->values();
        $apoUserMap = $apoUserIds->isNotEmpty()
            ? DB::table('users')->whereIn('id', $apoUserIds)->get()->keyBy('id')
            : collect();

        $out = ['programadas' => [], 'realizadas' => [], 'canceladas' => [], 'no_asistio' => []];
        $validTzs = \DateTimeZone::listIdentifiers();

        foreach ($rows as $r) {
            $tz = in_array($r->tz, $validTzs, true) ? $r->tz : 'UTC';

            $start = Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_inicio}", $tz);
            $end   = $r->hora_fin
                ? Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_fin}", $tz)
                : (clone $start);

            $canCancel = ($r->estado === 'programada') && now($tz)->lt($start->copy()->subHours(24));

            $proNom = $this->nombreFlexible($profMap->get($r->profesional_id), 'Profesional');

            if ($r->paciente_id) {
                $titular = $this->nombreFlexible($pacMap->get($r->paciente_id), 'Paciente');
            } else {
                $apoRow = $apoMap->get($r->apoderado_id);
                $titular = $this->nombreFlexible($apoRow, '');
                if ($titular === '' && $apoRow && !empty($apoRow->usuario_id)) {
                    $titular = $this->nombreFlexible($apoUserMap->get($apoRow->usuario_id), '');
                }
                if ($titular === '') $titular = 'Apoderado';
            }

            $card = [
                'id'             => $r->id,
                'apoderado_id'   => $r->apoderado_id,
                'paciente_id'    => $r->paciente_id,
                'profesional_id' => $r->profesional_id,
                'titular'        => $titular,
                'profesional'    => $proNom,
                'fecha'          => $r->fecha,
                'hora_inicio'    => $r->hora_inicio,
                'hora_fin'       => $r->hora_fin,
                'tz'             => $tz,
                'start_iso'      => $start->toIso8601String(),
                'end_iso'        => $end->toIso8601String(),
                'motivo'         => $r->motivo,
                'estado'         => $r->estado,
                'meet_link'      => $r->meet_link,
                'google_event_id' => $r->google_event_id,
                'calendar_id'    => $r->calendar_id,
                'can_cancel'     => $canCancel,
                'agendado_por'   => [
                    'tipo'        => $r->agendado_por,
                    'usuario_id'  => $r->agendado_por_usuario_id,
                    'paciente_id' => $r->agendado_por_paciente_id,
                    'nombre'      => $r->agendado_por_nombre,
                ],
            ];

            $bucket = $r->estado;
            if (!isset($out[$bucket])) $bucket = 'programadas';
            $out[$bucket][] = $card;
        }

        return response()->json($out);
    }

    /*INDEX MINE*/

    public function indexMine(Request $request)
    {
        $auth = $request->user();

        $rawTz = (string) $request->query('tz', 'America/Lima');
        $tz = trim(explode(' ', $rawTz)[0]);

        $rolNombre = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $rolesProfesionales = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares'];

        $q = Cita::query();

        if (in_array($rolNombre, $rolesProfesionales, true)) {
            $q->where('profesional_id', $auth->id);
        } else {
            $paHeader = (string) $request->header('Perfil-Activo', '');
            if ($paHeader === 'apoderado') {
                $apoderadoId = (int) DB::table('apoderado')->where('usuario_id', $auth->id)->value('id');
                if (!$apoderadoId) {
                    return response()->json(['programadas' => [], 'realizadas' => [], 'canceladas' => []]);
                }
                $q->where('apoderado_id', $apoderadoId);
            } else {
                $pacienteId = null;
                if (str_starts_with($paHeader, 'paciente:')) {
                    $pacienteId = (int) substr($paHeader, strlen('paciente:'));
                } elseif (ctype_digit($paHeader)) {
                    $pacienteId = (int) $paHeader;
                } else {
                    $pacienteId = (int) $request->query('paciente_id', 0);
                }

                if (!$pacienteId) {
                    return response()->json([
                        'message' => 'Falta paciente_id (usa el header Perfil-Activo o ?paciente_id=).'
                    ], 422);
                }
                $q->where('paciente_id', (int) $pacienteId);
            }
        }

        $rows = $q->orderBy('fecha', 'asc')->orderBy('hora_inicio', 'asc')->get();

        if ($rows->isEmpty()) {
            return response()->json(['programadas' => [], 'realizadas'  => [], 'canceladas'  => []]);
        }

        $profIds = $rows->pluck('profesional_id')->unique()->values();
        $pacIds  = $rows->pluck('paciente_id')->filter()->unique()->values();
        $apoIds  = $rows->pluck('apoderado_id')->filter()->unique()->values();

        $profMap = DB::table('users')->whereIn('id', $profIds)->get()->keyBy('id');
        $pacMap  = $pacIds->isNotEmpty() ? DB::table('paciente')->whereIn('id', $pacIds)->get()->keyBy('id') : collect();
        $apoMap  = $apoIds->isNotEmpty() ? DB::table('apoderado')->whereIn('id', $apoIds)->get()->keyBy('id') : collect();

        // usuarios de apoderados para fallback
        $apoUserIds = $apoMap->pluck('usuario_id')->filter()->unique()->values();
        $apoUserMap = $apoUserIds->isNotEmpty()
            ? DB::table('users')->whereIn('id', $apoUserIds)->get()->keyBy('id')
            : collect();

        $in24h = now($tz)->copy()->addDay();

        $fmt = function ($cita) use ($profMap, $pacMap, $apoMap, $apoUserMap, $tz, $in24h) {
            $proNom = $this->nombreFlexible($profMap->get($cita->profesional_id), 'Usuario ' . $cita->profesional_id);

            if ($cita->paciente_id) {
                $titular = $this->nombreFlexible($pacMap->get($cita->paciente_id), 'Paciente ' . $cita->paciente_id);
            } else {
                $apoRow = $apoMap->get($cita->apoderado_id);
                $titular = $this->nombreFlexible($apoRow, '');
                if ($titular === '' && $apoRow && !empty($apoRow->usuario_id)) {
                    $titular = $this->nombreFlexible($apoUserMap->get($apoRow->usuario_id), '');
                }
                if ($titular === '') $titular = 'Apoderado ' . $cita->apoderado_id;
            }

            $start = Carbon::createFromFormat('Y-m-d H:i:s', $cita->fecha . ' ' . $cita->hora_inicio, $tz);
            $end   = $cita->hora_fin
                ? Carbon::createFromFormat('Y-m-d H:i:s', $cita->fecha . ' ' . $cita->hora_fin, $tz)
                : (clone $start)->addMinutes(30);

            $canCancel = ($cita->estado === 'programada') && $start->gte($in24h);

            return [
                'id'              => $cita->id,
                'estado'          => $cita->estado,
                'motivo'          => $cita->motivo,
                'tz'              => $cita->tz,
                'fecha'           => $cita->fecha,
                'hora_inicio'     => $cita->hora_inicio,
                'hora_fin'        => $cita->hora_fin,
                'start_iso'       => $start->toIso8601String(),
                'end_iso'         => $end->toIso8601String(),
                'meet_link'       => $cita->meet_link,
                'google_event_id' => $cita->google_event_id,
                'calendar_id'     => $cita->calendar_id,
                'profesional'     => [
                    'id'     => $cita->profesional_id,
                    'nombre' => $proNom,
                ],
                'titular'         => $titular,
                'apoderado_id'    => $cita->apoderado_id,
                'paciente_id'     => $cita->paciente_id,
                'can_cancel'      => $canCancel,
                'agendado_por'    => [
                    'tipo'        => $cita->agendado_por,
                    'usuario_id'  => $cita->agendado_por_usuario_id,
                    'paciente_id' => $cita->agendado_por_paciente_id,
                    'nombre'      => $cita->agendado_por_nombre,
                ],
            ];
        };

        $programadas = [];
        $realizadas  = [];
        $canceladas  = [];

        foreach ($rows as $r) {
            $item = $fmt($r);
            switch ($r->estado) {
                case 'programada':
                    $programadas[] = $item;
                    break;
                case 'realizada':
                    $realizadas[]  = $item;
                    break;
                case 'cancelada':
                    $canceladas[]  = $item;
                    break;
                default:
                    $programadas[] = $item;
            }
        }

        return response()->json([
            'programadas' => $programadas,
            'realizadas'  => $realizadas,
            'canceladas'  => $canceladas,
        ]);
    }

    /* CANCELAR */

    public function cancel(Request $request, Cita $cita)
    {
        $authId = $request->user()->id;

        if ($cita->estado !== 'programada') {
            return response()->json(['message' => 'La cita no está en estado programada.'], 422);
        }

        $isProfesional = ($cita->profesional_id === $authId);

        // apoderado por paciente
        $apoderadoUsuarioId = DB::table('apoderado')
            ->join('paciente', 'paciente.apoderado_id', '=', 'apoderado.id')
            ->where('paciente.id', $cita->paciente_id)
            ->value('apoderado.usuario_id');

        // apoderado por cita de apoderado (paciente_id null)
        if (!$apoderadoUsuarioId && $cita->apoderado_id) {
            $apoderadoUsuarioId = DB::table('apoderado')
                ->where('id', $cita->apoderado_id)
                ->value('usuario_id');
        }

        $isApoderado = ($apoderadoUsuarioId === $authId);

        if (!($isProfesional || $isApoderado)) {
            return response()->json(['message' => 'No tienes permisos para cancelar esta cita.'], 403);
        }
        // Regla: solo se puede cancelar con 24h de anticipación
        $tzList = \DateTimeZone::listIdentifiers();
        $tz     = in_array($cita->tz, $tzList, true) ? $cita->tz : 'America/Lima';

        $start = Carbon::createFromFormat('Y-m-d H:i:s', "{$cita->fecha} {$cita->hora_inicio}", $tz);

        // Si faltan < 24h (o ya pasó), bloquear
        if (now($tz)->gte($start->copy()->subHours(24))) {
            return response()->json([
                'message' => 'Las citas solo pueden cancelarse con 24 horas de anticipación.',
            ], 422);
        }


        // Cancelar en Google (si existe evento)
        $googleOk = null;
        if ($cita->google_event_id) {
            $calendarId = $cita->calendar_id ?: GoogleCalendarService::calendarIdForUser($cita->profesional_id);
            $svc = new GoogleCalendarService();
            $result = $svc->deleteEventForUser(
                profesionalUserId: $cita->profesional_id,
                eventId: $cita->google_event_id,
                calendarId: $calendarId
            );
            $googleOk = (bool)($result['ok'] ?? false);
        }

        $cita->estado = 'cancelada';
        $cita->save();

        return response()->json([
            'message'        => 'Cita cancelada',
            'cita_id'        => $cita->id,
            'estado'         => $cita->estado,
            'google_deleted' => $googleOk,
        ]);
    }

    public function misCitasProfesionalAgrupadas(Request $request): JsonResponse
    {
        $auth = $request->user();
        $rol  = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $rolesProfesionales = ['Terapeuta', 'Médico', 'Nutricionista', 'Doctora', 'Mentor Familiar', 'Mentor de Pares'];

        if (!in_array($rol, $rolesProfesionales, true)) {
            return response()->json(['message' => 'Solo profesionales/mentores.'], 403);
        }

        $tz       = (string) $request->query('tz', 'America/Lima');
        $nowRef   = now($tz);
        $validTzs = \DateTimeZone::listIdentifiers();

        // Filtros
        $estado = (string) $request->query('estado', '');   // programada|realizada|cancelada|no_asistio
        $desde  = (string) $request->query('desde', '');   
        $hasta  = (string) $request->query('hasta', '');    

        //Query base (solo del profesional autenticado
        $q = DB::table('cita as c')
            ->select(
                'c.id',
                'c.apoderado_id',
                'c.paciente_id',
                'c.profesional_id',
                'c.fecha',
                'c.hora_inicio',
                'c.hora_fin',
                'c.tz',
                'c.motivo',
                'c.estado',
                'c.meet_link',
                'c.google_event_id',
                'c.calendar_id',
                'c.agendado_por',
                'c.agendado_por_usuario_id',
                'c.agendado_por_paciente_id',
                'c.agendado_por_nombre'
            )
            ->where('c.profesional_id', $auth->id);

        if ($estado !== '') {
            $q->where('c.estado', $estado);
        }
        if ($desde !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $desde)) {
            $q->whereDate('c.fecha', '>=', $desde);
        }
        if ($hasta !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $hasta)) {
            $q->whereDate('c.fecha', '<=', $hasta);
        }

        $rows = $q->orderBy('c.fecha', 'asc')->orderBy('c.hora_inicio', 'asc')->get();

        //Precargas para nombres
        $profRow = DB::table('users')->where('id', $auth->id)->first();
        $pacIds  = $rows->pluck('paciente_id')->filter()->unique()->values();
        $apoIds  = $rows->pluck('apoderado_id')->filter()->unique()->values();
        $pacMap  = $pacIds->isNotEmpty() ? DB::table('paciente')->whereIn('id', $pacIds)->get()->keyBy('id') : collect();
        $apoMap  = $apoIds->isNotEmpty() ? DB::table('apoderado')->whereIn('id', $apoIds)->get()->keyBy('id') : collect();
        $apoUserIds = $apoMap->pluck('usuario_id')->filter()->unique()->values();
        $apoUserMap = $apoUserIds->isNotEmpty() ? DB::table('users')->whereIn('id', $apoUserIds)->get()->keyBy('id') : collect();

        //Salida agrupada
        $out = ['programadas' => [], 'pasadas' => [], 'canceladas' => []];

        foreach ($rows as $r) {
            $tzRow = in_array($r->tz, $validTzs, true) ? $r->tz : $tz;

            $start = Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_inicio}", $tzRow);
            $end   = $r->hora_fin
                ? Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_fin}", $tzRow)
                : (clone $start);

            // Nombres amigables
            $proNom = $this->nombreFlexible($profRow, 'Profesional');
            if ($r->paciente_id) {
                $titular = $this->nombreFlexible($pacMap->get($r->paciente_id), 'Paciente');
            } else {
                $apoRow = $apoMap->get($r->apoderado_id);
                $titular = $this->nombreFlexible($apoRow, '');
                if ($titular === '' && $apoRow && !empty($apoRow->usuario_id)) {
                    $titular = $this->nombreFlexible($apoUserMap->get($apoRow->usuario_id), '');
                }
                if ($titular === '') $titular = 'Apoderado';
            }

            // Flags útiles para UI
            $canCancel = ($r->estado === 'programada') && $start->gte($nowRef->copy()->addDay());          // >= 24h
            $isSoon    = ($r->estado === 'programada') && $start->between($nowRef, $nowRef->copy()->addMinutes(10));

            $card = [
                'id'              => $r->id,
                'titular'         => $titular,
                'profesional'     => $proNom,
                'fecha'           => $r->fecha,
                'hora_inicio'     => $r->hora_inicio,
                'hora_fin'        => $r->hora_fin,
                'tz'              => $tzRow,
                'start_iso'       => $start->toIso8601String(),
                'end_iso'         => $end->toIso8601String(),
                'motivo'          => $r->motivo,
                'estado'          => $r->estado,
                'meet_link'       => $r->meet_link,
                'google_event_id' => $r->google_event_id,
                'calendar_id'     => $r->calendar_id,
                'can_cancel'      => $canCancel,
                'is_soon'         => $isSoon,
            ];

            // Clasificación en "cuadros"
            if ($r->estado === 'cancelada') {
                $out['canceladas'][] = $card;
            } elseif ($r->estado === 'programada' && $start->gte($nowRef)) {
                $out['programadas'][] = $card;
            } else {
                $out['pasadas'][] = $card;
            }
        }

        $resumen = [
            'programadas' => count($out['programadas']),
            'pasadas'     => count($out['pasadas']),
            'canceladas'  => count($out['canceladas']),
        ];

        return response()->json([
            'programadas' => $out['programadas'],
            'pasadas'     => $out['pasadas'],
            'canceladas'  => $out['canceladas'],
            'resumen'     => $resumen,
        ], 200);
    }

    public function repositorio(Request $request): JsonResponse
    {
        $auth = $request->user();

        // Permitir solo a Operario / Admin (ajusta si necesitas más)
        $rolNombre = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $permitidos = ['Operario', 'Admin', 'Administrador'];
        if (!in_array($rolNombre, $permitidos, true)) {
            return response()->json(['message' => 'No autorizado.'], 403);
        }

        $tz     = (string) $request->query('tz', 'America/Lima');
        $estado = (string) $request->query('estado', ''); 
        $rol    = (string) $request->query('rol', '');  
        $desde  = (string) $request->query('desde', '');  
        $hasta  = (string) $request->query('hasta', ''); 
        $doc    = trim((string) $request->query('documento', ''));
        $pacId  = (int) $request->query('paciente_id', 0);
        $apoId  = (int) $request->query('apoderado_id', 0);

        $nowRef = now($tz);

        $q = DB::table('cita as c')
            ->select(
                'c.id',
                'c.apoderado_id',
                'c.paciente_id',
                'c.profesional_id',
                'c.fecha',
                'c.hora_inicio',
                'c.hora_fin',
                'c.tz',
                'c.motivo',
                'c.estado',
                'c.meet_link',
                'c.google_event_id',
                'c.calendar_id',
                DB::raw('u.id as prof_id'),
                DB::raw('COALESCE(u.name, TRIM(CONCAT(u.nombre," ",u.ape_paterno," ",u.ape_materno))) as prof_nombre'),
                DB::raw('r.nombre as prof_rol')
            )
            ->leftJoin('users as u', 'u.id', '=', 'c.profesional_id')
            ->leftJoin('rol as r', 'r.id', '=', 'u.rol_id');

        // Filtro por rol del profesional
        if ($rol !== '') {
            $q->where('r.nombre', $rol);
        }

        // Filtros por estado (y "pasadas")
        if ($estado !== '') {
            if ($estado === 'pasadas') {
                // realizadas | no_asistio | programadas vencidas
                $cut = $nowRef->format('Y-m-d H:i:s');
                $q->where(function ($w) use ($cut) {
                    $w->whereIn('c.estado', ['realizada', 'no_asistio'])
                        ->orWhere(function ($w2) use ($cut) {
                            $w2->where('c.estado', 'programada')
                                ->whereRaw("CONCAT(c.fecha,' ',COALESCE(c.hora_fin,c.hora_inicio)) < ?", [$cut]);
                        });
                });
            } else {
                $q->where('c.estado', $estado);
            }
        }

        // Rango de fechas (en base a c.fecha)
        if ($desde !== '') $q->where('c.fecha', '>=', $desde);
        if ($hasta !== '') $q->where('c.fecha', '<=', $hasta);

        // Filtro por documento
        if ($doc !== '') {
            if (!preg_match('/^[A-Za-z0-9]{8,12}$/', $doc)) {
                return response()->json(['message' => 'Documento inválido (8–12 alfanum).'], 422);
            }

            $resolveDocCol = function (string $table): ?string {
                if (!Schema::hasTable($table)) return null;
                foreach (['num_documento', 'numero_documento', 'dni', 'documento', 'doc'] as $col) {
                    if (Schema::hasColumn($table, $col)) return $col;
                }
                return null;
            };

            $pacCol = $resolveDocCol('paciente');
            $apoCol = $resolveDocCol('apoderado');

            $pacMatches = collect();
            $apoMatches = collect();

            if ($pacCol) {
                $pacMatches = DB::table('paciente')->where($pacCol, $doc)->pluck('id');
            }
            if ($apoCol) {
                $apoMatches = DB::table('apoderado')->where($apoCol, $doc)->pluck('id');
            }

            $q->where(function ($w) use ($pacMatches, $apoMatches) {
                if ($pacMatches->count() > 0) $w->orWhereIn('c.paciente_id', $pacMatches);
                if ($apoMatches->count() > 0) $w->orWhereIn('c.apoderado_id', $apoMatches);
                // Si no hay matches, fuerza vacío
                if ($pacMatches->count() === 0 && $apoMatches->count() === 0) {
                    $w->whereRaw('1=0');
                }
            });
        }

        $rows = $q->orderBy('c.fecha', 'desc')->orderBy('c.hora_inicio', 'desc')->paginate(10);

        // Precarga para nombres
        $profIds = $rows->pluck('profesional_id')->filter()->unique()->values();
        $pacIds  = $rows->pluck('paciente_id')->filter()->unique()->values();
        $apoIds  = $rows->pluck('apoderado_id')->filter()->unique()->values();

        $pacMap  = $pacIds->isNotEmpty() ? DB::table('paciente')->whereIn('id', $pacIds)->get()->keyBy('id') : collect();
        $apoMap  = $apoIds->isNotEmpty() ? DB::table('apoderado')->whereIn('id', $apoIds)->get()->keyBy('id') : collect();
        $apoUserIds = $apoMap->pluck('usuario_id')->filter()->unique()->values();
        $apoUserMap = $apoUserIds->isNotEmpty() ? DB::table('users')->whereIn('id', $apoUserIds)->get()->keyBy('id') : collect();

        $data = [];
        $contadores = ['programadas' => 0, 'pasadas' => 0, 'canceladas' => 0];

        foreach ($rows as $r) {
            $tzRow = in_array($r->tz, \DateTimeZone::listIdentifiers(), true) ? $r->tz : $tz;

            $start = Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_inicio}", $tzRow);
            $end   = $r->hora_fin
                ? Carbon::createFromFormat('Y-m-d H:i:s', "{$r->fecha} {$r->hora_fin}", $tzRow)
                : (clone $start);

            $profRow = DB::table('users')->where('id', $auth->id)->first();

            $proNom = $this->nombreFlexible($profRow, 'Profesional');
            $titular = '';
            $tipo = '';

            if ($r->paciente_id) {
                // Si es paciente, mostrar nombre del paciente
                $titular = $this->nombreFlexible($pacMap->get($r->paciente_id), 'Paciente');
                $tipo = 'Paciente'; // Asignamos tipo paciente
            } elseif ($r->apoderado_id) {
                // Si es apoderado, buscar en la tabla de apoderados
                $apoRow = $apoMap->get($r->apoderado_id);

                // Verificamos si existe un apoderado y si tiene un usuario asociado
                if ($apoRow && !empty($apoRow->usuario_id)) {
                    // Buscamos el usuario correspondiente al apoderado en la tabla 'users'
                    $userRow = DB::table('users')->where('id', $apoRow->usuario_id)->first();

                    // Si existe el usuario, obtenemos el nombre y apellido
                    if ($userRow) {
                        $titular = $this->nombreFlexible($userRow, 'Apoderado');
                    } else {
                        // Si no existe el usuario asociado, mantenemos 'Apoderado'
                        $titular = 'Apoderado';
                    }
                } else {
                    // Si no hay usuario asociado, mantenemos 'Apoderado'
                    $titular = 'Apoderado';
                }

                $tipo = 'Apoderado'; // Asignamos tipo apoderado
            }

            // Flags útiles para UI
            $canCancel = ($r->estado === 'programada') && $start->gte($nowRef->copy()->addDay());          // >= 24h
            $isSoon    = ($r->estado === 'programada') && $start->between($nowRef, $nowRef->copy()->addMinutes(10));

            $card = [
                'id'              => $r->id,
                'titular'         => $titular,
                'tipo'            => $tipo, // Añadimos el tipo (Paciente o Apoderado)
                'profesional'     => $proNom,
                'fecha'           => $r->fecha,
                'hora_inicio'     => $r->hora_inicio,
                'hora_fin'        => $r->hora_fin,
                'tz'              => $tzRow,
                'start_iso'       => $start->toIso8601String(),
                'end_iso'         => $end->toIso8601String(),
                'motivo'          => $r->motivo,
                'estado'          => $r->estado,
                'meet_link'       => $r->meet_link,
                'google_event_id' => $r->google_event_id,
                'calendar_id'     => $r->calendar_id,
                'can_cancel'      => $canCancel,
                'is_soon'         => $isSoon,
            ];

            // Clasificación en "cuadros"
            if ($r->estado === 'cancelada') {
                $contadores['canceladas']++;
                $bucket = 'cancelada';
            } elseif ($r->estado === 'programada' && $start->gte($nowRef)) {
                $contadores['programadas']++;
                $bucket = 'programada';
            } else {
                $contadores['pasadas']++;
                $bucket = 'pasada';
            }

            $data[] = [
                'id'          => $r->id,
                'fecha'       => $r->fecha,
                'hora_inicio' => $r->hora_inicio,
                'hora_fin'    => $r->hora_fin,
                'tz'          => $tzRow,
                'estado'      => $r->estado,
                'bucket'      => $bucket, // programada|pasada|cancelada (para pintar)
                'motivo'      => $r->motivo,
                'meet_link'   => $r->meet_link,
                'google_event_id' => $r->google_event_id,
                'calendar_id' => $r->calendar_id,
                'profesional' => [
                    'id'   => $r->prof_id ?? $r->profesional_id,
                    'rol'  => $r->prof_rol,
                    'nombre' => $r->prof_nombre ?: $this->nombreProfesionalPorId((int)$r->profesional_id),
                ],
                'paciente' => $r->paciente_id ? [
                    'id' => $r->paciente_id,
                    'nombre' => $this->nombrePacientePorId((int)$r->paciente_id),
                ] : null,
                'apoderado' => $r->apoderado_id ? [
                    'id' => $r->apoderado_id,
                    'nombre' => $this->nombreApoderadoPorId((int)$r->apoderado_id, null),
                ] : null,
                'titular' => $titular,
                'tipo' => $tipo, // Añadimos el tipo a la respuesta
            ];
        }

        return response()->json([
            'data'    => $data,
            'resumen' => [
                'programadas' => $contadores['programadas'],
                'pasadas'     => $contadores['pasadas'],
                'canceladas'  => $contadores['canceladas'],
            ],
            'pagination' => [
                'total'        => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page'    => $rows->lastPage(),
                'per_page'     => $rows->perPage(),
            ]
        ], 200);
    }

    public function staffPermitidos(Request $request): JsonResponse
    {
        $auth = $request->user();
        $rolNombre = DB::table('rol')->where('id', $auth->rol_id)->value('nombre');
        $perfil = (string) $request->header('Perfil-Activo', '');

        // Base: solo roles habilitados
        $base = DB::table('users as u')
            ->join('rol as r', 'r.id', '=', 'u.rol_id')
            ->whereIn('r.nombre', $this->allowedRoles)
            ->select(
                'u.id',
                // Nombre + apellidos reales (si existen)
                DB::raw("
                NULLIF(
                    TRIM(CONCAT(
                        COALESCE(u.nombre,''),' ',
                        COALESCE(u.ape_paterno,''),' ',
                        COALESCE(u.ape_materno,'')
                    )),
                    ''
                ) as nombre_apellidos
            "),
                // Fallback legible
                DB::raw("
                COALESCE(
                    NULLIF(TRIM(CONCAT(u.nombre,' ',u.ape_paterno,' ',u.ape_materno)), ''),
                    NULLIF(u.name, ''),
                    u.email
                ) as base_label
            "),
                'r.nombre as rol'
            );

        if (in_array($rolNombre, $this->allowedRoles, true)) {
            // Profesional autenticado: solo él mismo
            $base->where('u.id', $auth->id);
        } elseif ($rolNombre === 'Apoderado') {
            // Resolver apoderado_id según Perfil-Activo
            $apoderadoId = null;

            if ($perfil === 'apoderado' || $perfil === '') {
                $apoderadoId = (int) DB::table('apoderado')
                    ->where('usuario_id', $auth->id)
                    ->value('id');
            } elseif (str_starts_with($perfil, 'paciente:')) {
                $pacienteId = (int) substr($perfil, strlen('paciente:'));
                $apoderadoId = (int) DB::table('paciente')
                    ->where('id', $pacienteId)
                    ->value('apoderado_id');
            } elseif (ctype_digit($perfil)) {
                $pacienteId = (int) $perfil;
                $apoderadoId = (int) DB::table('paciente')
                    ->where('id', $pacienteId)
                    ->value('apoderado_id');
            }

            if ($apoderadoId > 0) {
                $profIds = DB::table('asignacion_staff')
                    ->where('apoderado_id', $apoderadoId)
                    ->pluck('facilitadora_usuario_id')
                    ->filter()
                    ->unique()
                    ->values();

                if ($profIds->isEmpty()) {
                    return response()->json([], 200);
                }

                $base->whereIn('u.id', $profIds);
            } else {
                // No hay apoderado resuelto -> no listar nada
                return response()->json([], 200);
            }
        } else {
            // Otros roles: conservador, no listamos nada
            return response()->json([], 200);
        }

        $rows = $base->orderBy('nombre_apellidos')->get();

        // Formato final: Nombre Apellidos — Rol (sin tocar el front)
        $out = $rows->map(function ($r) {
            $nombre = $r->nombre_apellidos ?: $r->base_label;
            $label  = $nombre . ' — ' . $r->rol;

            return [
                'id'               => $r->id,
                'rol'              => $r->rol,
                'label'            => $label,       // lo que el front ya muestra
                'label_con_rol'    => $label,       // por compatibilidad si lo usas en otro lado
                'nombre_apellidos' => $r->nombre_apellidos,
            ];
        })->values();

        return response()->json($out, 200);
    }
}
