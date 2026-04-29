<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Services\GoogleCalendarService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CalendariosController extends Controller
{
    /** Solo estos roles pueden listar/gestionar su Google Calendar */
    private array $allowedRoles = [
        'Terapeuta', 'Médico', 'Nutricionista', 'Mentor Familiar', 'Mentor de Pares',
    ];

    /**
     * GET /api/google/calendars
     * Lista los calendarios de Google del usuario autenticado.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // Restringir por rol
        $rolNombre = DB::table('rol')->where('id', $user->rol_id)->value('nombre');
        if (!in_array($rolNombre, $this->allowedRoles, true)) {
            return response()->json(['message' => 'Tu rol no puede gestionar Google Calendar.'], 403);
        }

        // Servicio Google para este usuario
        $service = GoogleCalendarService::forUserId($user->id);
        if (!$service) {
            return response()->json([
                'connected' => false,
                'reason'    => 'sin_conexion_google',
                'items'     => [],
            ], 409);
        }

        try {
            $items   = [];
            $pageTok = null;

            do {
                $resp = $service->calendarList->listCalendarList([
                    'pageToken' => $pageTok,
                    'minAccessRole' => 'owner',
                ]);

                foreach ($resp->getItems() as $cal) {
                    $items[] = [
                        'id'         => $cal->getId(),
                        'summary'    => $cal->getSummary(),
                        'primary'    => (bool) $cal->getPrimary(),
                        'accessRole' => $cal->getAccessRole(),
                        'timeZone'   => $cal->getTimeZone(),
                        'selected'   => (bool) $cal->getSelected(),
                    ];
                }

                $pageTok = $resp->getNextPageToken();
            } while ($pageTok);

            return response()->json([
                'connected' => true,
                'items'     => $items,
            ]);

        } catch (\Throwable $e) {
            return response()->json([
                'connected' => true,
                'items'     => [],
                'reason'    => 'google_error',
                'error'     => $e->getMessage(),
            ], 500);
        }
    }

    public function store(Request $request): JsonResponse
{
    $user = $request->user();

    // roles permitidos
    $rolNombre = DB::table('rol')->where('id', $user->rol_id)->value('nombre');
    $allowed = ['Terapeuta','Médico','Nutricionista','Mentor Familiar','Mentor de Pares'];
    if (!in_array($rolNombre, $allowed, true)) {
        return response()->json(['message' => 'Tu rol no puede gestionar Google Calendar.'], 403);
    }

    // validar payload
    $data = $request->validate([
        'availability_calendar_id'       => 'required|string',
        'availability_calendar_summary'  => 'nullable|string',
    ]);

    // asegurar que el usuario tiene conexión Google
    $service = GoogleCalendarService::forUserId($user->id);
    if (!$service) {
        return response()->json(['message' => 'Sin conexión con Google.'], 409);
    }

    // guardar en user_google_accounts
    \App\Models\UserGoogleAccount::updateOrCreate(
        ['user_id' => $user->id],
        [
            'availability_calendar_id'      => $data['availability_calendar_id'],
            'availability_calendar_summary' => $data['availability_calendar_summary'] ?? null,
        ]
    );

    return response()->json(['ok' => true]);
}

}
