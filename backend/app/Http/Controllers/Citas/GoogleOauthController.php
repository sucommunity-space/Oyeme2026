<?php

namespace App\Http\Controllers\Citas;

use App\Http\Controllers\Controller;
use App\Models\UserGoogleAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GoogleOauthController extends Controller
{
    // Roles que SÍ pueden conectar su Google Calendar
    private array $allowedRoles = [
        'Terapeuta',
        'Médico',
        'Nutricionista',
        'Mentor Familiar',
        'Mentor de Pares',
    ];

    private function client(): \Google\Client
    {
        $c = new \Google\Client();
        $c->setClientId(config('services.google.client_id'));
        $c->setClientSecret(config('services.google.client_secret'));
        $c->setRedirectUri(config('services.google.redirect'));
        $c->setAccessType('offline');
        $c->setPrompt('consent select_account');
        $c->setIncludeGrantedScopes(true);

        // Scopes: Calendar (crear/leer), email para identificar cuenta
        $c->addScope(\Google\Service\Calendar::CALENDAR);
        $c->addScope('openid');
        $c->addScope('https://www.googleapis.com/auth/userinfo.email');

        return $c;
    }

    // GET /api/google/redirect  (protegido con auth:sanctum)
    public function redirect(Request $request)
    {
        $user = $request->user();

        // Validar rol permitido
        $rolNombre = DB::table('rol')->where('id', $user->rol_id)->value('nombre');
        if (!in_array($rolNombre, $this->allowedRoles, true)) {
            return response()->json([
                'message' => 'Tu rol no está habilitado para conectar Google Calendar.'
            ], 403);
        }

        // Generar STATE y amarrarlo al user_id
        $state = Str::random(40);
        Cache::put('google_oauth_state_' . $state, $user->id, now()->addMinutes(10));

        $client = $this->client();
        $client->setState($state);

        return redirect()->away($client->createAuthUrl());
    }

    // GET /api/google/callback  (público; validamos con STATE)
    public function callback(Request $request)
    {
        // Si usuario canceló en Google
        if ($request->query('error')) {
            $reason = $request->query('error');
            $front  = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
            return redirect($front . '/google/error?reason=' . $reason);
        }

        $state  = (string) $request->query('state', '');
        $userId = Cache::pull('google_oauth_state_' . $state);
        if (!$userId) {
            $front = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
            return redirect($front . '/google/error?reason=state_invalid');
        }

        $client = $this->client();
        $code   = $request->query('code');
        if (!$code) {
            $front = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
            return redirect($front . '/google/error?reason=no_code');
        }

        $token = $client->fetchAccessTokenWithAuthCode($code);
        if (isset($token['error'])) {
            $front = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
            return redirect($front . '/google/error?reason=token_error');
        }

        $accessToken  = $token['access_token'] ?? null;
        $refreshToken = $token['refresh_token'] ?? null;   // solo llega la 1ª vez
        $expiresIn    = $token['expires_in'] ?? null;

        // Reusar refresh_token previo si Google no lo envía esta vez
        $existing = UserGoogleAccount::where('user_id', $userId)->first();
        if (!$refreshToken && $existing) {
            $refreshToken = $existing->refresh_token;
        }
        if (!$refreshToken) {
            $front = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
            return redirect($front . '/google/error?reason=no_refresh_token');
        }

        // Obtener email Google
        $client->setAccessToken($token);
        $oauth2 = new \Google\Service\Oauth2($client);
        $me = $oauth2->userinfo->get();
        $googleEmail = $me->email ?? null;

        // Guardar/actualizar la cuenta Google del usuario (tabla user_google_accounts)
        UserGoogleAccount::updateOrCreate(
            ['user_id' => $userId],
            [
                'google_email'     => $googleEmail,
                'calendar_id'      => null, // usar 'primary' por defecto
                'refresh_token'    => $refreshToken,
                'access_token'     => $accessToken,
                'token_expires_at' => $expiresIn ? now()->addSeconds((int)$expiresIn) : null,
                'connected_at'     => now(),
                'scopes'           => ['calendar', 'openid', 'email'],
            ]
        );

        $front = rtrim(env('FRONTEND_APP_URL', 'http://localhost:5173'), '/');
        return redirect($front . '/google/success');
    }

// GET /api/google/redirect-url (protegido) — para SPA: devuelve la URL de consentimiento
    public function redirectUrl(Request $request)
    {
        $user = $request->user();

        $rolNombre = DB::table('rol')->where('id', $user->rol_id)->value('nombre');
        if (!in_array($rolNombre, $this->allowedRoles, true)) {
            return response()->json(['message' => 'Tu rol no está habilitado para conectar Google Calendar.'], 403);
        }

        $state = Str::random(40);
        Cache::put('google_oauth_state_' . $state, $user->id, now()->addMinutes(10));

        $client = $this->client();
        $client->setState($state);

        return response()->json([
            'auth_url' => $client->createAuthUrl(),
        ]);
    }
}
