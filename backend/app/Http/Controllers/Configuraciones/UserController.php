<?php

namespace App\Http\Controllers\Configuraciones;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use Illuminate\Support\Facades\Storage; 
use Carbon\Carbon;

class UserController extends Controller
{
    // Retorna los datos del usuario autenticado
    public function me(Request $request)
    {
        $user = $request->user();

        $nextAllowed = null;
        if ($user->last_profile_edit_at) {
            $nextAllowed = Carbon::parse($user->last_profile_edit_at)->addMonths(5);
        }

        return response()->json([
            'user' => $user,
            'next_allowed_edit' => $nextAllowed ? $nextAllowed->toDateTimeString() : null,
        ]);
    }

    // Actualiza datos del usuario autenticado
    public function update(Request $request)
    {
        $user = Auth::user();

        $request->validate([
            'nombre' => 'nullable|string|max:255',
            'ape_paterno' => 'nullable|string|max:255',
            'ape_materno' => 'nullable|string|max:255',
            'telefono' => 'nullable|string|max:15',
            'email' => 'nullable|email|unique:users,email,' . $user->id,
            'foto_perfil' => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
            'eliminar_foto' => 'nullable|boolean',
        ]);

        //Bloquear edición de datos personales cada 5 meses
        $editingPersonalData =
            $request->filled('nombre') ||
            $request->filled('ape_paterno') ||
            $request->filled('ape_materno') ||
            $request->filled('telefono');

        if ($editingPersonalData) {
            if ($user->last_profile_edit_at) {
                $nextAllowed = Carbon::parse($user->last_profile_edit_at)->addMonths(5);

                if (now()->lt($nextAllowed)) {
                    return response()->json([
                        'message' => '❌ Solo puedes actualizar tu información personal cada 5 meses',
                        'next_allowed_edit' => $nextAllowed->toDateTimeString(),
                    ], 403);
                }
            }

            // Si pasó la validación, actualiza y guarda la fecha
            $user->nombre = $request->nombre ?? $user->nombre;
            $user->ape_paterno = $request->ape_paterno ?? $user->ape_paterno;
            $user->ape_materno = $request->ape_materno ?? $user->ape_materno;
            $user->telefono = $request->telefono ?? $user->telefono;

            $user->last_profile_edit_at = now();
        }

        // Foto de perfil
        if ($request->eliminar_foto) {
            if ($user->foto_perfil && Storage::disk('public')->exists($user->foto_perfil)) {
                Storage::disk('public')->delete($user->foto_perfil);
            }
            $user->foto_perfil = null;
        }

        if ($request->hasFile('foto_perfil')) {
            if ($user->foto_perfil && Storage::disk('public')->exists($user->foto_perfil)) {
                Storage::disk('public')->delete($user->foto_perfil);
            }
            $path = $request->file('foto_perfil')->store('fotos_perfil', 'public');
            $user->foto_perfil = $path;
        }

        $user->save();

        return response()->json([
            'message' => 'Perfil actualizado correctamente',
            'user' => $user
        ]);
    }

    // Actualiza solo la contraseña del usuario autenticado
    public function updatePassword(Request $request)
    {
        $user = Auth::user();

        $request->validate([
            'actual' => 'required|string',
            'nueva' => 'required|string|min:6|confirmed', // usa campo "nueva_confirmation"
        ]);

        // Verificar que la contraseña actual es correcta
        if (!Hash::check($request->actual, $user->password)) {
            return response()->json(['message' => 'La contraseña actual es incorrecta'], 400);
        }

        // Guardar nueva contraseña
        $user->password = Hash::make($request->nueva);
        $user->save();

        return response()->json(['message' => 'Contraseña actualizada correctamente']);
    }
}
