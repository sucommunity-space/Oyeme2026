<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Models\User;

class UsuarioController extends Controller
{
    // GET /api/usuarios?search=&nombre=&ape_paterno=&ape_materno=&per_page=15&page=1
    public function index(Request $request)
    {
        $perPage     = (int) ($request->integer('per_page') ?: 15);
        $search      = trim((string) $request->query('search', ''));
        $nombre      = trim((string) $request->query('nombre', ''));
        $apePaterno  = trim((string) $request->query('ape_paterno', ''));
        $apeMaterno  = trim((string) $request->query('ape_materno', ''));

        $query = User::query();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('nombre', 'like', "%$search%")
                  ->orWhere('ape_paterno', 'like', "%$search%")
                  ->orWhere('ape_materno', 'like', "%$search%")
                  ->orWhere('name', 'like', "%$search%")
                  ->orWhere('email', 'like', "%$search%");
            });
        } else {
            if ($nombre !== '')     $query->where('nombre', 'like', "%$nombre%");
            if ($apePaterno !== '') $query->where('ape_paterno', 'like', "%$apePaterno%");
            if ($apeMaterno !== '') $query->where('ape_materno', 'like', "%$apeMaterno%");
        }

        $users = $query->latest('id')->paginate($perPage);

        // Ocultar campos sensibles / no deseados
        $users->setCollection(
            $users->getCollection()->map(fn ($u) => $u->makeHidden(['remember_token', 'foto_perfil']))
        );

        return response()->json($users);
    }

    // GET /api/usuarios/{id}
    public function show($id)
    {
        $user = User::findOrFail($id)->makeHidden(['remember_token', 'foto_perfil']);
        return response()->json($user);
    }

    // POST /api/usuarios
    public function store(Request $request)
    {
        $data = $request->validate([
            'rol_id'      => ['required','integer','exists:rol,id'],
            'nombre'      => ['required','string','max:150'],
            'ape_paterno' => ['nullable','string','max:100'],
            'ape_materno' => ['nullable','string','max:100'],
            'telefono'    => ['nullable','string','max:20'],
            'name'        => ['required','string','max:255','unique:users,name'],
            'email'       => ['required','email','max:150','unique:users,email'],
            'password'    => ['required','string','min:8','confirmed'],
            'foto_perfil' => ['nullable','string','max:255'],
            'estado'      => ['boolean'],
        ]);

        $data['password'] = Hash::make($data['password']);

        $user = User::create($data)->makeHidden(['remember_token', 'foto_perfil']);

        return response()->json($user, 201);
    }

    // PUT/PATCH /api/usuarios/{id}
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $data = $request->validate([
            'rol_id'      => ['sometimes','required','integer','exists:rol,id'],
            'nombre'      => ['sometimes','required','string','max:150'],
            'ape_paterno' => ['nullable','string','max:100'],
            'ape_materno' => ['nullable','string','max:100'],
            'telefono'    => ['nullable','string','max:20'],
            'name'        => ['sometimes','required','string','max:255', Rule::unique('users','name')->ignore($user->id)],
            'email'       => ['sometimes','required','email','max:150', Rule::unique('users','email')->ignore($user->id)],
            'password'    => ['nullable','string','min:8','confirmed'],
            'foto_perfil' => ['nullable','string','max:255'],
            'estado'      => ['boolean'],
        ]);

        if (!empty($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $user->update($data);

        return response()->json($user->makeHidden(['remember_token', 'foto_perfil']));
    }

    // DELETE /api/usuarios/{id}
    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->delete();
        return response()->json(null, 204);
    }

    // GET /api/usuarios/roles
    public function roles()
    {
        $roles = DB::table('rol')->select('id','nombre')->orderBy('nombre')->get();
        return response()->json($roles);
    }
}