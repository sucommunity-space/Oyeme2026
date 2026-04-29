<?php

namespace App\Services;

use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use App\Models\UserGoogleAccount;
use Google\Client;
use Google\Service\Calendar;

class GoogleCalendarService
{
    public static function forUserId(int $userId): ?Calendar
    {
        $record = UserGoogleAccount::where('user_id', $userId)->first();
        if (!$record || !$record->refresh_token) {
            return null;
        }

        $client = new Client();
        $client->setClientId(config('services.google.client_id'));
        $client->setClientSecret(config('services.google.client_secret'));
        $client->setRedirectUri(config('services.google.redirect'));
        $client->setAccessType('offline');
        $client->setIncludeGrantedScopes(true);
        $client->addScope(Calendar::CALENDAR);
        $client->refreshToken($record->refresh_token);

        return new Calendar($client);
    }

    public static function calendarIdForUser(int $userId): string
    {
        $acc = UserGoogleAccount::where('user_id', $userId)->first();
        if ($acc?->availability_calendar_id) return $acc->availability_calendar_id;
        if ($acc?->calendar_id)              return $acc->calendar_id;
        return 'primary';
    }

    public function createEventForUser(
        int $profesionalUserId,
        string $summary,
        string $description,
        string $startIso,
        string $endIso,
        string $tz = 'America/Lima',
        array $attendeesEmails = [],
        string $calendarId = 'primary'
    ): array {
        $acc = UserGoogleAccount::where('user_id', $profesionalUserId)->first();
        if (!$acc || empty($acc->refresh_token)) {
            return ['ok' => false, 'reason' => 'sin_conexion_google'];
        }

        $client = new Client();
        $client->setClientId(config('services.google.client_id'));
        $client->setClientSecret(config('services.google.client_secret'));
        $client->setRedirectUri(config('services.google.redirect'));
        $client->setAccessType('offline');
        $client->setIncludeGrantedScopes(true);
        $client->addScope(Calendar::CALENDAR);

        $mustRefresh = true;
        if (!empty($acc->access_token) && $acc->token_expires_at && now()->lt($acc->token_expires_at)) {
            $client->setAccessToken($acc->access_token);
            $mustRefresh = false;
        }
        if ($mustRefresh) {
            $ref = $client->fetchAccessTokenWithRefreshToken($acc->refresh_token);
            if (!empty($ref['access_token'])) {
                $client->setAccessToken($ref['access_token']);
                $acc->access_token     = $ref['access_token'];
                $acc->token_expires_at = isset($ref['expires_in']) ? now()->addSeconds((int)$ref['expires_in']) : null;
                $acc->save();
            } else {
                return ['ok' => false, 'reason' => 'no_se_pudo_refrescar_token'];
            }
        }

        $cal = new Calendar($client);

        // --- attendees limpios + profesional forzado como asistente ---
        $clean = [];
        foreach ((array) $attendeesEmails as $e) {
            $e = strtolower(trim((string)$e));
            if ($e !== '' && filter_var($e, FILTER_VALIDATE_EMAIL)) {
                $clean[$e] = ['email' => $e];
            }
        }
        $proGoogleMail = $acc->google_email ?? null;
        if ($proGoogleMail) {
            $clean[strtolower($proGoogleMail)] = [
                'email'          => $proGoogleMail,
                'responseStatus' => 'accepted',
            ];
        }
        $attendees = array_values($clean);

        $eventBody = new \Google\Service\Calendar\Event([
            'summary'       => $summary,
            'description'   => $description,
            'start'         => ['dateTime' => $startIso, 'timeZone' => $tz],
            'end'           => ['dateTime' => $endIso,   'timeZone' => $tz],
            'attendees'     => $attendees,
            'conferenceData' => [
                'createRequest' => [
                    'requestId' => (string) Str::uuid(),
                    'conferenceSolutionKey' => ['type' => 'hangoutsMeet'],
                ],
            ],
            'reminders' => [
                'useDefault' => false,
                'overrides'  => [
                    ['method' => 'email', 'minutes' => 24 * 60],
                    ['method' => 'popup', 'minutes' => 10],
                ],
            ],
        ]);

        try {
            $created = $cal->events->insert(
                $calendarId,
                $eventBody,
                [
                    'conferenceDataVersion' => 1,
                    'sendUpdates'           => 'all',
                    'sendNotifications'     => true,
                ]
            );

            // Link de Meet
            $meet = $created->getHangoutLink();
            if (!$meet && $created->getConferenceData()?->getEntryPoints()) {
                foreach ($created->getConferenceData()->getEntryPoints() as $ep) {
                    if ($ep->getEntryPointType() === 'video' && $ep->getUri()) {
                        $meet = $ep->getUri();
                        break;
                    }
                }
            }

            $googleAttendees = [];
            if (is_array($created->getAttendees())) {
                foreach ($created->getAttendees() as $ga) {
                    $googleAttendees[] = [
                        'email'          => $ga->getEmail(),
                        'responseStatus' => $ga->getResponseStatus(),
                        'self'           => $ga->getSelf(),
                    ];
                }
            }
            Log::info('[GC] Evento creado', [
                'calendar_id'      => $calendarId,
                'event_id'         => $created->getId(),
                'summary'          => $created->getSummary(),
                'start'            => $created->getStart()?->getDateTime(),
                'end'              => $created->getEnd()?->getDateTime(),
                'meet_link'        => $meet,
                'attendees_env'    => array_map(fn($a) => $a['email'], $attendees),
                'google_attendees' => $googleAttendees,
            ]);

            return [
                'ok'          => true,
                'event_id'    => $created->getId(),
                'html_link'   => $created->getHtmlLink(),
                'meet_link'   => $meet,
                'calendar_id' => $calendarId,
                'attendees'   => array_map(fn($a) => $a['email'], $attendees),
                'raw'         => $created,
            ];
        } catch (\Throwable $e) {
            Log::warning('[GC] Error al crear evento', [
                'calendar_id' => $calendarId,
                'error'       => $e->getMessage(),
            ]);
            return ['ok' => false, 'reason' => 'google_error', 'error' => $e->getMessage()];
        }
    }

    public function deleteEventForUser(
        int $profesionalUserId,
        string $eventId,
        ?string $calendarId = null
    ): array {
        // Obtener servicio Calendar autenticado para el usuario
        $cal = self::forUserId($profesionalUserId);
        if (!$cal) {
            return ['ok' => false, 'reason' => 'sin_conexion_google'];
        }

        // Resolver calendarId (availability -> calendar_id -> primary)
        $calendarId = $calendarId ?: self::calendarIdForUser($profesionalUserId);

        try {
            $cal->events->delete($calendarId, $eventId, [
                'sendUpdates' => 'all',
            ]);

            return [
                'ok'          => true,
                'event_id'    => $eventId,
                'calendar_id' => $calendarId,
            ];
        } catch (\Google\Service\Exception $e) {
            $code = $e->getCode();
            // Si ya no existe (404/410), lo consideramos “ok” para no bloquear la cancelación local
            if (in_array($code, [404, 410], true)) {
                return [
                    'ok'          => true,
                    'event_id'    => $eventId,
                    'calendar_id' => $calendarId,
                    'reason'      => 'already_deleted',
                ];
            }
            Log::warning('[GC] Error al borrar evento', [
                'calendar_id' => $calendarId,
                'event_id'    => $eventId,
                'code'        => $code,
                'error'       => $e->getMessage(),
            ]);
            return ['ok' => false, 'reason' => 'google_error', 'error' => $e->getMessage()];
        } catch (\Throwable $e) {
            Log::warning('[GC] Excepción al borrar evento', [
                'calendar_id' => $calendarId,
                'event_id'    => $eventId,
                'error'       => $e->getMessage(),
            ]);
            return ['ok' => false, 'reason' => 'exception', 'error' => $e->getMessage()];
        }
    }
}
