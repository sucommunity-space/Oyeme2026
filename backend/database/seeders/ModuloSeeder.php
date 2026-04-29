<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Modulo;
use App\Models\Submodulo;

class ModuloSeeder extends Seeder
{
    public function run(): void
    {
        $modulos = [
            [
                'nombre' => 'Módulo de invitado',
                'icon' => 'account_circle',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Información', 'icon' => 'info', 'descripcion' => null, 'ruta' => '/invitado/info'],
                    ['nombre' => 'Cómo será tu recorrido', 'icon' => 'map', 'descripcion' => null, 'ruta' => '/invitado/recorrido'],
                ]
            ],
            [
                'nombre' => 'Citas',
                'icon' => 'event',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Test Óyeme', 'icon' => 'quiz', 'descripcion' => null, 'ruta' => '/citas/test'],
                    ['nombre' => 'Selección de staff', 'icon' => 'groups', 'descripcion' => null, 'ruta' => '/citas/staff'],
                    ['nombre' => 'Registrar cita', 'icon' => 'event_available', 'descripcion' => null, 'ruta' => '/citas/registrar'],
                    ['nombre' => 'Historial de citas', 'icon' => 'history', 'descripcion' => null, 'ruta' => '/citas/historial'],
                    ['nombre' => 'Gestión de citas', 'icon' => 'event_note', 'descripcion' => null, 'ruta' => '/citas/gestion'],
                    ['nombre' => 'Cita asistida', 'icon' => 'event_available', 'descripcion' => null, 'ruta' => '/citas/agendar'],
                    ['nombre' => 'Repositorio de citas', 'icon' => 'folder_shared', 'descripcion' => null, 'ruta' => '/citas/repositorio'],
                ]
            ],

            [
                'nombre' => 'Atención',
                'icon' => 'medical_services',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Gestión de pacientes', 'icon' => 'people', 'descripcion' => null, 'ruta' => '/atencion/pacientes'],
                    ['nombre' => 'Registrar atención y tratamiento', 'icon' => 'add_task', 'descripcion' => null, 'ruta' => '/atencion/registrar'],
                    ['nombre' => 'Historial de atención y tratamiento', 'icon' => 'assignment', 'descripcion' => null, 'ruta' => '/atencion/historial'],
                    ['nombre' => 'Registrar recomendación', 'icon' => 'recommend', 'descripcion' => null, 'ruta' => '/atencion/recomendacion'],
                    ['nombre' => 'Repositorio de atención', 'icon' => 'folder_shared', 'descripcion' => null, 'ruta' => '/atencion/repositorio'],
                ]
            ],
            [
                'nombre' => 'Retroalimentación',
                'icon' => 'feedback',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Repositorio de paciente', 'icon' => 'folder_shared', 'descripcion' => null, 'ruta' => '/retroalimentacion/repositorio'],
                    ['nombre' => 'Resumen de soporte', 'icon' => 'support_agent', 'descripcion' => null, 'ruta' => '/retroalimentacion/soporte'],
                    ['nombre' => 'Mi repositorio', 'icon' => 'folder_shared', 'descripcion' => null, 'ruta' => '/retroalimentacion/mirepositorio'],
                ]
            ],
            [
                'nombre' => 'Gestión de plataforma',
                'icon' => 'settings',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Solicitudes de acceso', 'icon' => 'vpn_key', 'descripcion' => null, 'ruta' => '/plataforma/solicitudes'],
                    ['nombre' => 'Miembros de la plataforma', 'icon' => 'group', 'descripcion' => null, 'ruta' => '/plataforma/miembros'],
                ]
            ],
            [
                'nombre' => 'Sistemas',
                'icon' => 'admin_panel_settings',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Gestión de usuarios', 'icon' => 'manage_accounts', 'descripcion' => null, 'ruta' => '/sistemas/usuarios'],
                ]
            ],
            [
                'nombre' => 'Configuraciones',
                'icon' => 'settings_applications',
                'descripcion' => null,
                'submodulos' => [
                    ['nombre' => 'Perfil', 'icon' => 'person', 'descripcion' => null, 'ruta' => '/configuracion/perfil'],
                    ['nombre' => 'Sobre mí', 'icon' => 'info_outline', 'descripcion' => null, 'ruta' => '/configuracion/sobre-mi'],
                    ['nombre' => 'Calendario', 'icon' => 'info_outline', 'descripcion' => null, 'ruta' => '/configuracion/google'],
                ]
            ],
        ];

        foreach ($modulos as $moduloData) {
            $submodulos = $moduloData['submodulos'];
            unset($moduloData['submodulos']);

            $modulo = Modulo::create($moduloData);

            foreach ($submodulos as $submoduloData) {
                $submoduloData['id_modulo'] = $modulo->id;
                Submodulo::create($submoduloData);
            }
        }
    }
}
