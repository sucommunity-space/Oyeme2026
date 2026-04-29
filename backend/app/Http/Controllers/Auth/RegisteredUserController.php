<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Support\Facades\DB;

class RegisteredUserController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'tipo_registro' => 'required|string|in:apoderado,facilitadora,mentor',

            // Campos comunes de usuario
            'name' => 'required|string|max:50|unique:users',
            'nombre' => 'required|string|max:150',
            'ape_paterno' => 'nullable|string|max:100',
            'ape_materno' => 'nullable|string|max:100',
            'telefono' => 'nullable|string|max:20',
            'email' => 'required|string|email|max:150|unique:users',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'rol_id' => 'required|integer|exists:rol,id'
        ]);

        DB::beginTransaction();

        try {
            // Crear usuario
            $user = User::create([
                'rol_id' => $request->rol_id,
                'nombre' => $request->nombre,
                'ape_paterno' => $request->ape_paterno,
                'ape_materno' => $request->ape_materno,
                'telefono' => $request->telefono,
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'estado' => 0,
            ]);

            /*
            APODERADO (con registro inicial de paciente)
            */
            if ($request->tipo_registro === 'apoderado') {
                $request->validate([
                    'pin' => 'required|string|min:4|max:10',
                    'tipo_documento' => 'required|string',
                    'num_documento' => 'required|string|max:20',
                    'fecha_nacimiento' => 'required|date',
                    'pais' => 'required|string',
                    'parentesco' => 'required|string',
                    'preferencia_contacto' => 'required|string',
                    'idiomas_preferidos' => 'required|string',
                    'acepta_terminos' => 'required|boolean',
                    'acepta_politica_privacidad' => 'required|boolean',
                    'autoriza_datos_salud' => 'required|boolean',
                    'permisos_comunicacion' => 'required|string',

                    // Paciente asociado
                    'paciente_nombre' => 'required|string|max:150',
                    'paciente_apellido_paterno' => 'required|string|max:100',
                    'paciente_apellido_materno' => 'required|string|max:100',
                    'paciente_fecha_nacimiento' => 'required|date',
                    'paciente_tipo_documento' => 'required|string',
                    'paciente_num_documento' => 'required|string',
                    'paciente_pais' => 'required|string',
                    'paciente_consentimiento_adolescente' => 'required|boolean',
                ]);

                $apoderado_id = DB::table('apoderado')->insertGetId([
                    'usuario_id' => $user->id,
                    'pin_hash' => Hash::make($request->pin),
                    'tipo_documento' => $request->tipo_documento,
                    'num_documento' => $request->num_documento,
                    'fecha_nacimiento' => $request->fecha_nacimiento,
                    'pais' => $request->pais,
                    'parentesco' => $request->parentesco,
                    'preferencia_contacto' => $request->preferencia_contacto,
                    'idiomas_preferidos' => $request->idiomas_preferidos,
                    'acepta_terminos' => $request->acepta_terminos,
                    'acepta_politica_privacidad' => $request->acepta_politica_privacidad,
                    'autoriza_datos_salud' => $request->autoriza_datos_salud,
                    'permisos_comunicacion' => $request->permisos_comunicacion,
                ]);

                DB::table('paciente')->insert([
                    'apoderado_id' => $apoderado_id,
                    'email' => $request->email,
                    'telefono' => $request->telefono,
                    'preferencia_contacto' => $request->preferencia_contacto,
                    'idiomas_preferidos' => $request->idiomas_preferidos,
                    'nombre' => $request->paciente_nombre,
                    'apellido_paterno' => $request->paciente_apellido_paterno,
                    'apellido_materno' => $request->paciente_apellido_materno,
                    'fecha_nacimiento' => $request->paciente_fecha_nacimiento,
                    'tipo_documento' => $request->paciente_tipo_documento,
                    'num_documento' => $request->paciente_num_documento,
                    'pais' => $request->paciente_pais,
                    'consentimiento_adolescente' => $request->paciente_consentimiento_adolescente,
                ]);
            }

            /*
            FACILITADORA
            */
            if ($request->tipo_registro === 'facilitadora') {
                $request->validate([
                    'disponibilidad_id' => 'nullable|integer|exists:disponibilidad,id',
                    'tipo_documento' => 'nullable|string|max:50',
                    'num_documento' => 'nullable|string|max:20',
                    'fecha_nacimiento' => 'nullable|date',
                    'pais' => 'nullable|string|max:100',
                    'especialidad' => 'nullable|string',
                    'anios_experiencia' => 'nullable|integer',
                    'experiencia_tca_anios' => 'nullable|integer',
                    'idiomas_atencion' => 'nullable|string',
                    'modalidad_atencion' => 'nullable|string',
                    'metodos_pago' => 'nullable|string',
                ]);

                DB::table('facilitadora')->insert([
                    'usuario_id' => $user->id,
                    'disponibilidad_id' => $request->disponibilidad_id,
                    'tipo_documento' => $request->tipo_documento,
                    'num_documento' => $request->num_documento,
                    'fecha_nacimiento' => $request->fecha_nacimiento,
                    'pais' => $request->pais,
                    'especialidad' => $request->especialidad,
                    'anios_experiencia' => $request->anios_experiencia,
                    'experiencia_tca_anios' => $request->experiencia_tca_anios,
                    'idiomas_atencion' => $request->idiomas_atencion,
                    'modalidad_atencion' => $request->modalidad_atencion,
                    'metodos_pago' => $request->metodos_pago,
                ]);
            }

            /*
            MENTORA
            */
            if ($request->tipo_registro === 'mentor') {
                $request->validate([
                    'disponibilidad_id' => 'nullable|integer|exists:disponibilidad,id',
                    'relacion_tca' => 'nullable|string',
                    'anios_experiencia' => 'nullable|integer',
                    'tiempo_recuperacion' => 'nullable|string',
                    'temas_apoyo' => 'nullable|string',
                    'actividades_ofrecidas' => 'nullable|string',
                    'antecedentes_policiales' => 'boolean',
                    'formacion_salvaguarda' => 'boolean',
                    'acuerdo_confidencialidad' => 'boolean',
                ]);

                DB::table('mentora')->insert([
                    'usuario_id' => $user->id,
                    'disponibilidad_id' => $request->disponibilidad_id,
                    'relacion_tca' => $request->relacion_tca,
                    'anios_experiencia' => $request->anios_experiencia,
                    'tiempo_recuperacion' => $request->tiempo_recuperacion,
                    'temas_apoyo' => $request->temas_apoyo,
                    'actividades_ofrecidas' => $request->actividades_ofrecidas,
                    'antecedentes_policiales' => $request->antecedentes_policiales,
                    'formacion_salvaguarda' => $request->formacion_salvaguarda,
                    'acuerdo_confidencialidad' => $request->acuerdo_confidencialidad,
                ]);
            }

            DB::commit();

            // Generar token
            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'message' => 'Registro exitoso',
                'usuario' => $user,
                'token' => $token
            ], 201);
        } catch (\Throwable $th) {
            DB::rollBack();
            return response()->json([
                'error' => 'Error al registrar usuario',
                'detalle' => $th->getMessage()
            ], 500);
        }
    }
}
