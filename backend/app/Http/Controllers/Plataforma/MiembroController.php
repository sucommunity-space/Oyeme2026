<?php

namespace App\Http\Controllers\Plataforma;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Apoderado;
use App\Models\Paciente;
use App\Models\Facilitadora;
use App\Models\Mentora;
use App\Models\Operaria;

class MiembroController extends Controller
{
    // Apoderados
    public function apoderados(Request $request)
    {
        $perPage = (int) ($request->integer('per_page') ?: 15);

        $apoderados = User::where('rol_id', 1) // rol_id=1 -> Apoderado
            ->select('id', 'nombre', 'ape_paterno', 'ape_materno', 'email', 'telefono')
            ->paginate($perPage);

        return response()->json($apoderados);
    }

    //Pacientes
    public function pacientes(Request $request)
    {
        $perPage = (int) ($request->integer('per_page') ?: 15);

        $pacientes = Paciente::select(
            'id',
            'nombre',
            'apellido_paterno as ape_paterno',
            'apellido_materno as ape_materno',
            'email',
            'telefono'
        )
            ->paginate($perPage);

        return response()->json($pacientes);
    }

    //Facilitadores
    public function facilitadores(Request $request)
    {
        $perPage = (int) ($request->integer('per_page') ?: 15);

        $facilitadores = User::whereIn('rol_id', [3, 4, 5]) // Terapeuta, Médico, Nutricionista
            ->select('id', 'nombre', 'ape_paterno', 'ape_materno', 'email', 'telefono', 'rol_id')
            ->paginate($perPage);

        return response()->json($facilitadores);
    }

    //Mentores
    public function mentores(Request $request)
    {
        $perPage = (int) ($request->integer('per_page') ?: 15);

        $mentores = User::whereIn('rol_id', [6, 7]) // Mentor Familiar, Mentor de Pares
            ->select('id', 'nombre', 'ape_paterno', 'ape_materno', 'email', 'telefono', 'rol_id')
            ->paginate($perPage);

        return response()->json($mentores);
    }

    //Operarios
    public function operarios(Request $request)
    {
        $perPage = (int) ($request->integer('per_page') ?: 15);

        $operarios = User::where('rol_id', 8) // Operario
            ->select('id', 'nombre', 'ape_paterno', 'ape_materno', 'email', 'telefono')
            ->paginate($perPage);

        return response()->json($operarios);
    }

    //Detalle de un miembro
    public function show($id)
    {
        // Buscar en Users
        $user = User::find($id);
        if ($user) {
            switch ($user->rol_id) {
                case 1: // Apoderado
                    $extra = Apoderado::where('usuario_id', $user->id)->first();
                    break;
                case 3:
                case 4:
                case 5: // Facilitadores
                    $extra = Facilitadora::where('usuario_id', $user->id)->first();
                    break;
                case 6:
                case 7: // Mentores
                    $extra = Mentora::where('usuario_id', $user->id)->first();
                    break;
                case 8: // Operario
                    $extra = Operaria::where('usuario_id', $user->id)->first();
                    break;
                default:
                    $extra = null;
            }

            return response()->json([
                'id'       => $user->id,
                'nombre'   => $user->nombre,
                'ape_paterno' => $user->ape_paterno,
                'ape_materno' => $user->ape_materno,
                'email'    => $user->email,
                'telefono' => $user->telefono,
                'rol_id'   => $user->rol_id,
                'extra'    => $extra,
            ]);
        }

        // Buscar en Paciente
        $paciente = Paciente::find($id);
        if ($paciente) {
            return response()->json([
                'id'       => $paciente->id,
                'nombre'   => $paciente->nombre,
                'ape_paterno' => $paciente->apellido_paterno,
                'ape_materno' => $paciente->apellido_materno,
                'email'    => $paciente->email,
                'telefono' => $paciente->telefono,
                'rol_id'   => 2, // Paciente
                'extra'    => $paciente,
            ]);
        }

        return response()->json(['message' => 'Miembro no encontrado'], 404);
    }

    //Detalles

    public function showApoderado($id)
    {
        $user = User::where('rol_id', 1)->findOrFail($id);
        $extra = Apoderado::where('usuario_id', $user->id)->first();
        return response()->json([
            'id' => $user->id,
            'nombre' => $user->nombre,
            'ape_paterno' => $user->ape_paterno,
            'ape_materno' => $user->ape_materno,
            'email' => $user->email,
            'telefono' => $user->telefono,
            'rol_id' => $user->rol_id,
            'extra' => $extra,
        ]);
    }

    public function showPaciente($id)
    {
        $paciente = Paciente::findOrFail($id);
        return response()->json([
            'id' => $paciente->id,
            'nombre' => $paciente->nombre,
            'ape_paterno' => $paciente->apellido_paterno,
            'ape_materno' => $paciente->apellido_materno,
            'email' => $paciente->email,
            'telefono' => $paciente->telefono,
            'rol_id' => 2,
            'extra' => $paciente,
        ]);
    }

    public function showFacilitador($id)
    {
        $user = User::whereIn('rol_id', [3, 4, 5])->findOrFail($id);
        $extra = Facilitadora::where('usuario_id', $user->id)->first();
        return response()->json([
            'id' => $user->id,
            'nombre' => $user->nombre,
            'ape_paterno' => $user->ape_paterno,
            'ape_materno' => $user->ape_materno,
            'email' => $user->email,
            'telefono' => $user->telefono,
            'rol_id' => $user->rol_id,
            'extra' => $extra,
        ]);
    }

    public function showMentor($id)
    {
        $user = User::whereIn('rol_id', [6, 7])->findOrFail($id);
        $extra = Mentora::where('usuario_id', $user->id)->first();
        return response()->json([
            'id' => $user->id,
            'nombre' => $user->nombre,
            'ape_paterno' => $user->ape_paterno,
            'ape_materno' => $user->ape_materno,
            'email' => $user->email,
            'telefono' => $user->telefono,
            'rol_id' => $user->rol_id,
            'extra' => $extra,
        ]);
    }

    public function showOperario($id)
    {
        $user = User::where('rol_id', 8)->findOrFail($id);
        $extra = Operaria::where('usuario_id', $user->id)->first();
        return response()->json([
            'id' => $user->id,
            'nombre' => $user->nombre,
            'ape_paterno' => $user->ape_paterno,
            'ape_materno' => $user->ape_materno,
            'email' => $user->email,
            'telefono' => $user->telefono,
            'rol_id' => $user->rol_id,
            'extra' => $extra,
        ]);
    }
}
