<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(Request $request)
    {
        // Validar datos de entrada
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        // Intentar autenticar
        if (!Auth::attempt($credentials)) {
            return response()->json([
                'message' => 'Credenciales incorrectas'
            ], 401);
        }

        // Buscar usuario con relación rol cargada
        /** @var \App\Models\User $user */
        $user = User::with('rol')->where('email', $request->email)->firstOrFail();
        
        // Generar token de Sanctum
        $token = $user->createToken('auth_token')->plainTextToken;

        // Respuesta JSON
        return response()->json([
            'message' => 'Login exitoso',
            'user'    => $user,  
            'token'   => $token
        ]);
    }


    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request)
    {
        $user = $request->user();

        // Si el usuario tiene un token de API, lo eliminamos
        if ($user && $user->currentAccessToken()) {
            $user->currentAccessToken()->delete();
        }

        // Si se usa sesión (SPA stateful con cookies), cerramos sesión y regeneramos token CSRF
        if (Auth::guard('web')->check()) {
            Auth::guard('web')->logout();
            $request->session()?->invalidate();
            $request->session()?->regenerateToken();
        }

        return response()->json([
            'message' => 'Logout exitoso'
        ], 200);
    }
}
