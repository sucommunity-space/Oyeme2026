<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\Rol;
use App\Models\Submodulo;

class RolSubmoduloSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('submodulo_rol')->truncate();

        $get = fn($nombre) => Submodulo::where('nombre', $nombre)->pluck('id')->first();

        // ==============================
        // VARIABLES POR CADA SUBMÓDULO
        // ==============================
        // Invitado
        $infoInvitado        = $get('Información');
        $recorridoInvitado   = $get('Cómo será tu recorrido');

        // Citas
        $testOyeme           = $get('Test Óyeme');
        $seleccionStaff      = $get('Selección de staff');
        $registrarCita       = $get('Registrar cita');
        $historialCitas      = $get('Historial de citas');
        $gestionCitas        = $get('Gestión de citas');
        $citaAsistida       = $get('Cita asistida');
        $repositorioCitas   = $get('Repositorio de citas');
        // Atención
        $gestionPacientes    = $get('Gestión de pacientes');
        $registrarAtencion   = $get('Registrar atención y tratamiento');
        $historialAtencion   = $get('Historial de atención y tratamiento');
        $registrarRecomend   = $get('Registrar recomendación');
        $repositorioAtencion   = $get('Repositorio de atención');

        // Retroalimentación
        $repositorioPaciente = $get('Repositorio de paciente');
        $resumenSoporte      = $get('Resumen de soporte');
        $miRepositorio      = $get('Mi repositorio');

        //Gestion de plataforma
        $solicitudAcceso = $get('Solicitudes de acceso');
        $MiembrosPlataforma = $get('Miembros de la plataforma');
        // Configuración
        $perfil              = $get('Perfil');
        $sobreMi             = $get('Sobre mí');
        $calendario          = $get('Calendario');

        // Sistemas
        $gestionUsuarios     = $get('Gestión de usuarios');

        // TODOS / FILTRADOS
        $todosSubmodulos = Submodulo::pluck('id')->toArray();
        $submodulosSinSistemas = Submodulo::whereHas('modulo', function ($q) {
            $q->where('nombre', '!=', 'Sistemas');
        })->pluck('id')->toArray();

        // MAPEO DE ROLES A SUBMÓDULOS
        $rolesPermisos = [
            // --- Apoderado ---
            'Apoderado' => [
                $seleccionStaff,
                $registrarCita,
                $historialCitas,
                $miRepositorio,
                $resumenSoporte,
                $perfil,
                $sobreMi
            ],

            // --- Paciente ---
            'Paciente' => [
                $seleccionStaff,
                $registrarCita,
                $historialCitas,
                $miRepositorio,
                $resumenSoporte,
                $perfil,
                $sobreMi,
                $testOyeme,
            ],

            // --- Profesionales ---
            'Terapeuta' => [
                $gestionCitas,
                $repositorioPaciente,
                $resumenSoporte,
                $gestionPacientes,
                $registrarAtencion,
                $historialAtencion,
                $perfil,
                $sobreMi,
                $calendario
            ],
            'Médico' => [
                $gestionCitas,
                $repositorioPaciente,
                $resumenSoporte,
                $gestionPacientes,
                $registrarAtencion,
                $historialAtencion,
                $perfil,
                $sobreMi,
                $calendario
            ],
            'Nutricionista' => [
                $gestionCitas,
                $repositorioPaciente,
                $resumenSoporte,
                $gestionPacientes,
                $registrarAtencion,
                $historialAtencion,
                $perfil,
                $sobreMi,
                $calendario
            ],

            // --- Mentores ---
            'Mentor Familiar' => [
                $gestionCitas,
                $repositorioPaciente,
                $resumenSoporte,
                $registrarRecomend,
                $gestionPacientes,
                $perfil,
                $sobreMi,
                $calendario
            ],
            'Mentor de Pares' => [
                $gestionCitas,
                $repositorioPaciente,
                $resumenSoporte,
                $registrarRecomend,
                $gestionPacientes,
                $perfil,
                $sobreMi,
                $calendario
            ],

            // --- Operario ---
            'Operario' => [
                $infoInvitado,
                $recorridoInvitado,
                $citaAsistida,
                $repositorioCitas,
                $repositorioAtencion,
                $perfil,
                $sobreMi,
                $solicitudAcceso,
                $MiembrosPlataforma,
            ],
            // --- Admin ---
            'Admin' => $todosSubmodulos,
        ];

        // INSERCIÓN EN PIVOTE
        foreach ($rolesPermisos as $rolNombre => $submoduloIds) {
            $rol = Rol::where('nombre', $rolNombre)->first();
            if (!$rol) continue;

            foreach ($submoduloIds as $idSub) {
                if (!$idSub) continue; // evitar nulos
                DB::table('submodulo_rol')->insert([
                    'id_rol' => $rol->id,
                    'id_submodulo' => $idSub,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }
}
