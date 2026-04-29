<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserGoogleAccount;
use App\Models\UserDisponibilidadBloque;
use App\Services\GoogleCalendarService;
use Carbon\Carbon;
use Carbon\CarbonInterval;

class DisponibilidadGenerator
{
    /**
     * Genera disponibilidad:
     *  - Si hay availability_calendar_id -> lee ventanas desde ese calendario en Google
     *  - Si no -> usa bloques semanales guardados en DB
     */
    public function build(User $profesional, Carbon $start, Carbon $end, int $slotMin, string $tz): array
    {
        $service = GoogleCalendarService::forUserId($profesional->id);
        if (!$service) {
            return [
                'calendarId' => null,
                'busy'       => [],
                'slots'      => [],
                'reason'     => 'sin_conexion_google',
            ];
        }

        // 1) Busy del calendario principal (lo ya reservado)
        $primaryId = GoogleCalendarService::calendarIdForUser($profesional->id);
        $busy = $this->fetchBusy($service, $primaryId, $start, $end, $tz);

        // 2) ¿Tiene calendario de disponibilidad en Google?
        $acc = UserGoogleAccount::where('user_id', $profesional->id)->first();
        if ($acc && $acc->availability_calendar_id) {
            $windows = $this->windowsFromGoogleCalendar($service, $acc->availability_calendar_id, $start, $end, $tz);
            $slots   = $this->slotsFromWindows($windows, $busy, $slotMin, $tz);

            return [
                'calendarId' => $acc->availability_calendar_id,
                'busy'       => $this->busyToIso($busy),
                'slots'      => $slots,
            ];
        }

        // 3) Fallback: bloques semanales en DB
        $slots = $this->slotsFromDbBlocks($profesional, $start, $end, $slotMin, $busy, $tz);

        return [
            'calendarId' => $primaryId,
            'busy'       => $this->busyToIso($busy),
            'slots'      => $slots,
        ];
    }

    /* ----------------- helpers ----------------- */

    /** Lee periodos ocupados (freebusy) */
    private function fetchBusy(\Google\Service\Calendar $service, string $calendarId, Carbon $start, Carbon $end, string $tz)
    {
        $fbReq = new \Google\Service\Calendar\FreeBusyRequest([
            'timeMin' => $start->clone()->utc()->toAtomString(),
            'timeMax' => $end->clone()->utc()->toAtomString(),
            'items'   => [['id' => $calendarId]],
        ]);
        $fb = $service->freebusy->query($fbReq);

        $busyItems = optional($fb->getCalendars()[$calendarId] ?? null)?->getBusy() ?? [];

        return collect($busyItems)->map(fn($b) => [
            'start' => Carbon::parse($b->start)->setTimezone($tz),
            'end'   => Carbon::parse($b->end)->setTimezone($tz),
        ]);
    }

    /** Convierte busy a ISO */
    private function busyToIso($busy): array
    {
        return $busy->map(fn($b) => [
            'start' => $b['start']->toIso8601String(),
            'end'   => $b['end']->toIso8601String(),
        ])->values()->all();
    }

    /** Obtiene ventanas disponibles desde un calendario de Google (eventos = ventanas) */
    private function windowsFromGoogleCalendar(
        \Google\Service\Calendar $service,
        string $calendarId,
        Carbon $start,
        Carbon $end,
        string $tz
    ): array {
        $events = $service->events->listEvents($calendarId, [
            'timeMin'       => $start->clone()->utc()->toAtomString(),
            'timeMax'       => $end->clone()->utc()->toAtomString(),
            'singleEvents'  => true,
            'orderBy'       => 'startTime',
            'showDeleted'   => false,
            // si quieres filtrar por palabra en el título: 'q' => '[DISP]'
        ]);

        $windows = [];
        foreach ($events->getItems() as $ev) {
            $s = $ev->getStart();
            $e = $ev->getEnd();

            // Puede venir dateTime o date (all-day)
            $ws = $s->getDateTime() ?: $s->getDate();
            $we = $e->getDateTime() ?: $e->getDate();

            $wStart = Carbon::parse($ws, $tz);
            $wEnd   = Carbon::parse($we, $tz);
            if ($s->getDate() && !$s->getDateTime()) {
                $wStart = $wStart->startOfDay();
            }
            if ($e->getDate() && !$e->getDateTime()) {
                $wEnd = $wEnd->endOfDay();
            }

            if ($wEnd->gt($wStart)) {
                $windows[] = ['start' => $wStart, 'end' => $wEnd];
            }
        }

        return $windows;
    }

    /** Genera slots (30', 45', etc) a partir de ventanas y restando busy */
    private function slotsFromWindows(array $windows, $busy, int $slotMin, string $tz): array
    {
        $slots    = [];
        $interval = CarbonInterval::minutes($slotMin);
        $limite   = now($tz)->addDay(); // ≥ 24h

        foreach ($windows as $w) {
            $s = $w['start']->copy();
            $e = $w['end']->copy();

            for ($p = $s->copy(); $p->lt($e); $p->add($interval)) {
                $q = $p->copy()->addMinutes($interval->totalMinutes);
                if ($q->gt($e)) break;

                if ($p->lt($limite)) continue;

                // ¿choca con ocupado?
                $overlap = $busy->first(fn($x) => !($x['end']->lte($p) || $x['start']->gte($q)));
                if (!$overlap) {
                    $slots[] = [
                        'start' => $p->toIso8601String(),
                        'end'   => $q->toIso8601String(),
                    ];
                }
            }
        }

        return $slots;
    }

    /** Fallback: genera slots desde bloques de la DB restando busy */
    private function slotsFromDbBlocks(
        User $profesional,
        Carbon $start,
        Carbon $end,
        int $slotMin,
        $busy,
        string $tz
    ): array {
        $bloques = UserDisponibilidadBloque::activos()
            ->where('user_id', $profesional->id)
            ->orderBy('dia_semana')
            ->orderBy('hora_inicio')
            ->get();

        if ($bloques->isEmpty()) {
            return [];
        }

        $slots    = [];
        $interval = CarbonInterval::minutes($slotMin);
        $limite   = now($tz)->addDay();

        $cursor = $start->copy()->startOfDay();
        while ($cursor->lte($end)) {
            $dow = (int) $cursor->dayOfWeek; // 0..6

            foreach ($bloques->where('dia_semana', $dow) as $b) {
                $bStart = Carbon::parse($cursor->format('Y-m-d').' '.$b->hora_inicio, $tz);
                $bEnd   = Carbon::parse($cursor->format('Y-m-d').' '.$b->hora_fin, $tz);
                if ($bEnd->lte($bStart)) continue;

                for ($p = $bStart->copy(); $p->lt($bEnd); $p->add($interval)) {
                    $q = $p->copy()->addMinutes($interval->totalMinutes);
                    if ($q->gt($bEnd)) break;

                    if ($p->lt($limite)) continue;

                    $overlap = $busy->first(fn($x) => !($x['end']->lte($p) || $x['start']->gte($q)));
                    if (!$overlap) {
                        $slots[] = [
                            'start' => $p->toIso8601String(),
                            'end'   => $q->toIso8601String(),
                        ];
                    }
                }
            }

            $cursor->addDay()->startOfDay();
        }

        return $slots;
    }
}
