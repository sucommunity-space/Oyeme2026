<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Models\Cita;
use App\Services\GoogleCalendarService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CitaAsistidaController extends Controller
{
    /** Profesionales autorizados para recibir citas */
    private array $allowedRoles = ['Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares', 'Doctora'];

    /**
     * POST /api/citas/asistida
     * Agenda una cita local + Google Calendar, determinando si es para Apoderado o Paciente
     * en base a "num_documento" (DNI) sin usar Perfil-Activo.
     */
    public function store(Request $request): JsonResponse
    {
        $auth = $request->user();

        // Validación mínima del payload
        $data = $request->validate([
            'num_documento'   => 'required|string|min:8|max:20',
            // Profesional (puede venir como staff_id por compat.)
            'profesional_id'  => 'nullable|integer',
            'staff_id'        => 'nullable|integer',
            // Ventana de tiempo (dos modos: start/end ISO o fecha + hora_inicio)
            'start'           => 'nullable|string',
            'end'             => 'nullable|string',
            'fecha'           => 'nullable|date_format:Y-m-d',
            'hora'            => 'nullable|string',
            'hora_inicio'     => 'nullable|string',
            'slot_minutos'    => 'nullable|integer|min:10|max:240',
            // Extras
            'tz'              => 'nullable|string',
            'motivo'          => 'nullable|string',
            'correo_contacto' => 'nullable|email',
            'correoContacto'  => 'nullable|email',
            'invitados_extra' => 'nullable',
            'invitadosExtra'  => 'nullable',
        ]);

        //Normalización de alias
        $profesionalId = (int) ($request->input('profesional_id') ?: $request->input('staff_id'));
        if ($profesionalId <= 0) {
            return response()->json(['message' => 'Falta profesional_id (o staff_id).'], 422);
        }

        $tz       = (string) $request->input('tz', 'America/Lima');
        $motivo   = (string) ($request->input('motivo') ?? '');
        $slotMin  = (int) ($request->input('slot_minutos') ?: 30);

        //Verificar rol del profesional
        $rolNombre = DB::table('rol')
            ->join('users', 'users.rol_id', '=', 'rol.id')
            ->where('users.id', $profesionalId)
            ->value('rol.nombre');

        if (!in_array((string)$rolNombre, $this->allowedRoles, true)) {
            return response()->json(['message' => 'El profesional seleccionado no puede recibir citas.'], 422);
        }

        //Resolver titular por num_documento (Paciente o Apoderado)
        $doc = trim((string)$request->input('num_documento'));

        // Detectar columnas típicas en ambas tablas
        $detCol = function (string $tabla): ?string {
            $cols = DB::getSchemaBuilder()->getColumnListing($tabla);
            foreach (['num_documento', 'numero_documento', 'dni', 'documento', 'doc'] as $c) {
                if (in_array($c, $cols, true)) return $c;
            }
            return null;
        };

        $pacDocCol = $detCol('paciente');
        $apoDocCol = $detCol('apoderado');

        $pacRow = $pacDocCol
            ? DB::table('paciente')->where($pacDocCol, $doc)->first()
            : null;

        $apoRow = $apoDocCol
            ? DB::table('apoderado')->where($apoDocCol, $doc)->first()
            : null;

        // Regla: si hay Paciente, se agenda como paciente; si no, como apoderado; si ninguno, error.
        $actorTipo      = null;
        $pacienteIdCita = null;
        $apoderadoIdCita = null;

        if ($pacRow) {
            $actorTipo = 'paciente';
            $pacienteIdCita = (int) $pacRow->id;
            $apoderadoIdDelPaciente = (int) ($pacRow->apoderado_id ?? 0);
            if ($apoderadoIdDelPaciente <= 0 && !$apoRow) {
                return response()->json(['message' => 'Paciente sin apoderado asociado.'], 422);
            }
            if ($apoderadoIdDelPaciente > 0) {
                $apoderadoIdCita = $apoderadoIdDelPaciente;
            } elseif ($apoRow) {
                $apoderadoIdCita = (int) $apoRow->id;
            }
        } elseif ($apoRow) {
            $actorTipo = 'apoderado';
            $apoderadoIdCita = (int) $apoRow->id;
        } else {
            return response()->json(['message' => 'No se encontró Paciente ni Apoderado con ese documento.'], 404);
        }

        //Verificar pertenencia a staff del profesional
        // (Para paciente usamos el apoderado “titular”; para apoderado usamos su propio ID)
        $apoForStaff = $actorTipo === 'paciente'
            ? (int) $apoderadoIdCita
            : (int) $apoderadoIdCita;

        $enStaff = DB::table('asignacion_staff')
            ->where('apoderado_id', $apoForStaff)
            ->where('facilitadora_usuario_id', $profesionalId)
            ->exists();

        if (!$enStaff) {
            $msg = $actorTipo === 'paciente'
                ? 'El profesional no está en el staff asignado del paciente.'
                : 'El profesional no está en el staff asignado del apoderado.';
            return response()->json(['message' => $msg], 422);
        }

        //Construir ventana de la cita
        try {
            if ($request->filled('start')) {
                $inicio = Carbon::parse((string)$request->input('start'))->setTimezone($tz);
                $fin    = $request->filled('end')
                    ? Carbon::parse((string)$request->input('end'))->setTimezone($tz)
                    : (clone $inicio)->addMinutes($slotMin);
            } else {
                $fecha      = (string) $request->input('fecha');
                $horaInicio = (string) ($request->input('hora_inicio') ?? $request->input('hora'));
                if (!$fecha || !$horaInicio) {
                    return response()->json(['message' => 'Faltan fecha u hora.'], 422);
                }
                // Aceptar H:i o H:i:s
                if (preg_match('/^\d{2}:\d{2}$/', $horaInicio)) $horaInicio .= ':00';
                $inicio = Carbon::createFromFormat('Y-m-d H:i:s', "{$fecha} {$horaInicio}", $tz);
                $fin    = (clone $inicio)->addMinutes($slotMin);
            }
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Fecha u hora inválida.'], 422);
        }

        // Regla ≥ 24h
        if ($inicio->lt(now($tz)->addDay())) {
            return response()->json(['message' => 'Las citas deben agendarse con 24 horas de anticipación.'], 422);
        }

        //Evitar solapes del profesional
        $fecha      = $inicio->format('Y-m-d');
        $horaInicio = $inicio->format('H:i:s');
        $hFin       = $fin->format('H:i:s');

        $solape = Cita::where('profesional_id', $profesionalId)
            ->where('fecha', $fecha)
            ->where('estado', 'programada')
            ->where(function ($q) use ($horaInicio, $hFin) {
                $q->where('hora_inicio', '<', $hFin)
                    ->where('hora_fin',    '>', $horaInicio);
            })
            ->exists();

        if ($solape) {
            return response()->json(['message' => 'Ese horario ya no está disponible.'], 409);
        }

        //Attendees (correo contacto + extras)
        $correoContacto = strtolower(trim((string) ($request->input('correo_contacto') ?: $request->input('correoContacto') ?: $auth->email)));
        $extrasInput    = $request->input('invitados_extra', $request->input('invitadosExtra', []));
        $extrasArr      = is_string($extrasInput)
            ? array_map('trim', array_filter(explode(',', $extrasInput)))
            : (is_array($extrasInput) ? $extrasInput : []);

        $extras = collect($extrasArr)
            ->map(fn($e) => strtolower(trim((string)$e)))
            ->filter(fn($e) => filter_var($e, FILTER_VALIDATE_EMAIL))
            ->values()
            ->all();

        $attendees = array_values(array_unique(array_merge($correoContacto ? [$correoContacto] : [], $extras)));

        //Nombres legibles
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

        $proNom = $nombreFlexible(DB::table('users')->where('id', $profesionalId)->first(), 'Profesional');
        if ($actorTipo === 'paciente') {
            $titularNom = $nombreFlexible(DB::table('paciente')->where('id', $pacienteIdCita)->first(), 'Paciente');
        } else {
            $apo = DB::table('apoderado')->where('id', $apoderadoIdCita)->first();
            $titularNom = $nombreFlexible($apo, '');
            if ($titularNom === '' && !empty($apo?->usuario_id)) {
                $titularNom = $nombreFlexible(DB::table('users')->where('id', $apo->usuario_id)->first(), 'Apoderado');
            }
            if ($titularNom === '') $titularNom = 'Apoderado';
        }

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

        //Crear en Google Calendar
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

        //Persistir Cita local
        $cita = Cita::create([
            'apoderado_id'    => $actorTipo === 'apoderado' ? $apoderadoIdCita : null, // Solo asignar apoderado si es apoderado
            'paciente_id'     => $actorTipo === 'paciente'  ? $pacienteIdCita  : null, // Solo asignar paciente si es paciente
            'profesional_id'  => $profesionalId,
            'fecha'           => $fecha,
            'hora_inicio'     => $horaInicio,
            'hora_fin'        => $hFin,
            'tz'              => $tz,
            'motivo'          => $motivo,
            'estado'          => 'programada',
            'google_event_id' => $google['event_id'] ?? null,
            'meet_link'       => $google['meet_link'] ?? null,
            'calendar_id'     => $google['calendar_id'] ?? $calendarId,
            // autoría (agendado “asistido” por quien llama este endpoint)
            'agendado_por'             => $actorTipo,
            'agendado_por_usuario_id'  => $auth->id,
            'agendado_por_paciente_id' => $actorTipo === 'paciente' ? $pacienteIdCita : null,
            'agendado_por_nombre'      => $titularNom,
        ]);


        //Registrar asistentes
        try {
            if (!empty($attendees)) {
                $now = now();
                $rows = [];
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
            }
        } catch (\Throwable $e) {
            
        }

        return response()->json([
            'message'        => 'Cita creada (asistida por DNI)',
            'cita_id'        => $cita->id,
            'meet_link'      => $cita->meet_link,
            'google_event'   => $cita->google_event_id,
            'profesional_id' => $profesionalId,
            'apoderado_id'   => $cita->apoderado_id,
            'paciente_id'    => $cita->paciente_id,
            'start'          => $inicio->toIso8601String(),
            'end'            => $fin->toIso8601String(),
            'attendees'      => $google['attendees'] ?? $attendees,
            'agendado_por'   => $actorTipo,
            'agendado_por_nombre'      => $titularNom,
            'agendado_por_paciente_id' => $actorTipo === 'paciente' ? $pacienteIdCita : null,
        ], 201);
    }
}
