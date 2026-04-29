<?php

namespace App\Http\Controllers\Plataforma;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;

class ConsultaAprobacionController extends Controller
{
    public function index(Request $request)
    {
        // ...
        $rol     = trim((string) $request->query('rol', ''));
        $estado  = $request->query('estado');
        $from    = $request->query('from');
        $to      = $request->query('to');
        $q       = $request->query('q');
        $perPage = (int) $request->query('per_page', 10);

        //Nunca listar estos roles
        $rolesExcluidos = ['Admin', 'Operario'];

        $query = User::with(['rol', 'apoderado.pacientes', 'facilitadora', 'mentora'])
            // Primero excluimos SIEMPRE en base a la relación rol
            ->whereHas('rol', function ($r) use ($rolesExcluidos) {
                $r->whereNotIn('nombre', $rolesExcluidos);
            })
            // Si viene filtro por rol (por nombre), lo aplicamos además
            ->when($rol !== '', function ($q2) use ($rol) {
                $q2->whereHas('rol', fn($r) => $r->where('nombre', $rol));
            });

        $perPage = (int) $request->query('per_page', 1000); // grande para filtrar en front
        $users = User::with(['rol', 'apoderado.pacientes', 'facilitadora', 'mentora'])
            ->orderBy('id') // por id, no por nombre
            ->paginate($perPage);

        return response()->json([
            'data' => $users->items(),
            'meta' => [
                'current_page' => $users->currentPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
                'last_page' => $users->lastPage(),
            ]
        ]);
    }


    public function cambiarEstado($id)
    {
        $user = User::findOrFail($id);
        $user->estado = !$user->estado;
        $user->save();

        return response()->json([
            'ok' => true,
            'id' => $user->id,
            'nuevo_estado' => (bool) $user->estado,
        ]);
    }
}
