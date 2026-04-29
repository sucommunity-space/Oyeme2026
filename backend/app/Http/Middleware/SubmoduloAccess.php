<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Support\Facades\Auth;
use App\Models\Submodulo;

class SubmoduloAccess
{
    /**
     * Revisa si la ruta solicitada corresponde a un submódulo
     * y valida que el rol del usuario tenga acceso.
     */
    public function handle($request, Closure $next)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'No autenticado'], 401);
        }

        // Normalizar ruta (quita prefijo /api)
        $ruta = '/' . trim($request->path(), '/');
        $ruta = str_replace('/api', '', $ruta);

        // Buscar submódulo con esa ruta
        $submodulo = Submodulo::where('ruta', $ruta)->first();

        // Si existe en tabla submodulo → verificar acceso
        if ($submodulo) {
            $hasAccess = $submodulo->roles()
                ->where('rol.id', $user->rol_id)
                ->exists();

            if (!$hasAccess) {
                return response()->json(['message' => 'Acceso denegado'], 403);
            }
        }

        // Si no existe como submódulo o tiene permiso, continuar
        return $next($request);
    }
}
