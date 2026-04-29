<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use App\Models\Apoderado;
use App\Models\Rol;

class PerfilController extends Controller
{
    // GET /api/perfiles
    public function index()
    {
        $user = Auth::user();

        /** @var \App\Models\User $user */
        if (!$user->relationLoaded('rol')) {
            $user->load('rol');
        }

        if (strtolower($user->rol->nombre) !== 'apoderado') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $apoderado = Apoderado::where('usuario_id', $user->id)
            ->with('pacientes')
            ->firstOrFail();

        $rolPacienteId = Rol::where('nombre', 'Paciente')->value('id');

        return response()->json([
            'apoderado' => [
                'id'           => $apoderado->id,
                'nombre'       => $user->nombre ?? $user->nickname ?? $user->email,
                'tipo'         => 'apoderado',
                'rol_id'       => $user->rol_id,
                'pin_required' => !empty($apoderado->pin_hash),
            ],
            'pacientes' => $apoderado->pacientes->map(fn ($p) => [
                'id'     => $p->id,
                'nombre' => $p->nombre,
                'tipo'   => 'paciente',
                'rol_id' => $rolPacienteId,
            ])->values(),
        ]);
    }

    // POST /api/perfiles/validar-pin
    public function validarPin(Request $request)
    {
        $request->validate(['pin' => 'required|digits_between:4,6']);

        $user = Auth::user();
        $apoderado = Apoderado::where('usuario_id', $user->id)->firstOrFail();

        if ($apoderado->pin_hash && Hash::check($request->pin, $apoderado->pin_hash)) {
            return response()->json(['ok' => true]);
        }

        return response()->json(['ok' => false, 'message' => 'PIN inválido'], 403);
    }
}
