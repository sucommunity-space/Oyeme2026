<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserDisponibilidadBloque;
use App\Models\UserGoogleAccount;
use App\Services\GoogleCalendarService;
use Carbon\Carbon;
use Carbon\CarbonInterval;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DisponibilidadController extends Controller
{
    /** Roles autorizados para ofrecer agenda */
    private array $allowedRoles = [
        'Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares',
    ];

    /**
     * GET /api/citas/disponibilidad/{profesional}
     * Genera slots leyendo primero el calendario de disponibilidad (si existe),
     * y en su defecto usando los bloques locales semanales.
     */
    public function __invoke(Request $request, User $profesional): JsonResponse
    {
        //Validar rol permitido
        $rolNombre = DB::table('rol')->where('id', $profesional->rol_id)->value('nombre');
        if (!in_array($rolNombre, $this->allowedRoles, true)) {
            return response()->json(['slots' => [], 'reason' => 'rol_no_permitido'], 403);
        }

        //Parámetros
        $tz      = (string) $request->input('tz', 'America/Lima');
        $dias    = (int) $request->input('dias', 14);
        $slotMin = (int) $request->input('slot', 30);

        $start = $request->filled('start')
            ? Carbon::parse($request->get('start'), $tz)->startOfDay()
            : now($tz)->startOfDay();

        $end = $request->filled('end')
            ? Carbon::parse($request->get('end'), $tz)->endOfDay()
            : $start->copy()->addDays($dias)->endOfDay();

        //Conexión Google
        $service = GoogleCalendarService::forUserId($profesional->id);
        if (!$service) {
            return response()->json(['slots' => [], 'reason' => 'sin_conexion_google'], 200);
        }

        $primaryCalendarId = GoogleCalendarService::calendarIdForUser($profesional->id);
        $availabilityId    = UserGoogleAccount::where('user_id', $profesional->id)->value('availability_calendar_id');

        //FreeBusy (ocupados) del calendario principal en la ventana pedida
        $fbReq = new \Google\Service\Calendar\FreeBusyRequest([
            'timeMin' => $start->clone()->utc()->toAtomString(),
            'timeMax' => $end->clone()->utc()->toAtomString(),
            'items'   => [['id' => $primaryCalendarId]],
        ]);
        $fb = $service->freebusy->query($fbReq);

        $busyItems = optional($fb->getCalendars()[$primaryCalendarId] ?? null)?->getBusy() ?? [];
        $busy = collect($busyItems)->map(fn ($b) => [
            'start' => Carbon::parse($b->start)->setTimezone($tz),
            'end'   => Carbon::parse($b->end)->setTimezone($tz),
        ]);

        $slots      = [];
        $ahora24    = now($tz)->addDay(); // regla ≥ 24h
        $interval   = CarbonInterval::minutes($slotMin);
        $windowsDbg = [];

        if ($availabilityId) {
            //Hay calendario de disponibilidad → leer "ventanas" como eventos
            $events = $service->events->listEvents($availabilityId, [
                'timeMin'      => $start->clone()->utc()->toAtomString(),
                'timeMax'      => $end->clone()->utc()->toAtomString(),
                'singleEvents' => true,         // expande recurrencias
                'orderBy'      => 'startTime',
            ]);

            $windows = [];
            foreach ($events->getItems() as $ev) {
                $stObj = $ev->getStart();
                $enObj = $ev->getEnd();
                $stStr = $stObj?->getDateTime() ?: $stObj?->getDate();
                $enStr = $enObj?->getDateTime() ?: $enObj?->getDate();

                if (!$stStr || !$enStr) continue;

                $ws = Carbon::parse($stStr)->setTimezone($tz);
                $we = Carbon::parse($enStr)->setTimezone($tz);

                if ($stObj?->getDate() && !$stObj?->getDateTime()) {
                    $ws = $ws->startOfDay();
                }
                if ($enObj?->getDate() && !$enObj?->getDateTime()) {
                    $we = $we->endOfDay();
                }
                if ($we->lte($ws)) continue;

                $windows[] = [$ws->copy(), $we->copy()];
                $windowsDbg[] = ['start' => $ws->toIso8601String(), 'end' => $we->toIso8601String()];
            }

            //Trocear cada ventana en slots, restando ocupados y ≥24h
            foreach ($windows as [$ws, $we]) {
                // alinear al múltiplo del slot
                $p = $ws->copy();
                // ceilMinutes existe en Carbon 2.x
                if (method_exists($p, 'ceilMinutes')) {
                    $p = $p->ceilMinutes($slotMin);
                }

                while ($p->lt($we)) {
                    $q = $p->copy()->addMinutes($slotMin);
                    if ($q->gt($we)) break;

                    if ($p->lt($ahora24)) { // regla ≥ 24h
                        $p->addMinutes($slotMin);
                        continue;
                    }

                    $overlap = $busy->first(fn ($b) => !($b['end']->lte($p) || $b['start']->gte($q)));
                    if (!$overlap) {
                        $slots[] = [
                            'start' => $p->toIso8601String(),
                            'end'   => $q->toIso8601String(),
                        ];
                    }
                    $p->addMinutes($slotMin);
                }
            }
        } else {
            //Fallback: bloques locales semanales (si existen)
            $bloques = UserDisponibilidadBloque::activos()
                ->where('user_id', $profesional->id)
                ->orderBy('dia_semana')
                ->orderBy('hora_inicio')
                ->get();

            if ($bloques->isEmpty()) {
                return response()->json([
                    'tz'                         => $tz,
                    'calendarId'                 => $primaryCalendarId,
                    'availability_calendar_id'   => null,
                    'slots'                      => [],
                    'busy'                       => $busy->map(fn ($b) => [
                        'start' => $b['start']->toIso8601String(),
                        'end'   => $b['end']->toIso8601String(),
                    ])->values(),
                    'reason'                     => 'sin_calendario_disponibilidad_y_sin_bloques',
                ]);
            }

            $cursor = $start->copy()->startOfDay();
            while ($cursor->lt($end)) {
                // 0..6 (Dom..Sáb)
                $dow    = (int) $cursor->dayOfWeek; 
                $delDia = $bloques->where('dia_semana', $dow);

                foreach ($delDia as $b) {
                    $bStart = Carbon::parse($cursor->format('Y-m-d') . ' ' . $b->hora_inicio, $tz);
                    $bEnd   = Carbon::parse($cursor->format('Y-m-d') . ' ' . $b->hora_fin, $tz);
                    if ($bEnd->lte($bStart)) continue;

                    $p = $bStart->copy();
                    if (method_exists($p, 'ceilMinutes')) {
                        $p = $p->ceilMinutes($slotMin);
                    }

                    while ($p->lt($bEnd)) {
                        $q = $p->copy()->addMinutes($slotMin);
                        if ($q->gt($bEnd)) break;

                        if ($p->lt($ahora24)) {
                            $p->addMinutes($slotMin);
                            continue;
                        }

                        $overlap = $busy->first(fn ($x) => !($x['end']->lte($p) || $x['start']->gte($q)));
                        if (!$overlap) {
                            $slots[] = [
                                'start' => $p->toIso8601String(),
                                'end'   => $q->toIso8601String(),
                            ];
                        }
                        $p->addMinutes($slotMin);
                    }
                }

                $cursor->addDay()->startOfDay();
            }
        }

        return response()->json([
            'tz'                         => $tz,
            'calendarId'                 => $primaryCalendarId,
            'availability_calendar_id'   => $availabilityId,
            'slots'                      => $slots,
            'busy'                       => $busy->map(fn ($b) => [
                'start' => $b['start']->toIso8601String(),
                'end'   => $b['end']->toIso8601String(),
            ])->values(),
            'windows'                    => $windowsDbg,
        ]);
    }
}
