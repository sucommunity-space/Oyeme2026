<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Rol;

class RolSeeder extends Seeder
{
    public function run(): void
    {
        Rol::insert([
            // Apoderado
            ['nombre' => 'Apoderado', 'descripcion' => 'Responsable de pacientes'],

            // Paciente (nuevo)
            ['nombre' => 'Paciente', 'descripcion' => 'Usuario paciente del sistema'],

            // Profesionales de la salud
            ['nombre' => 'Terapeuta', 'descripcion' => 'Profesional de terapia'],
            ['nombre' => 'Médico', 'descripcion' => 'Profesional médico'],
            ['nombre' => 'Nutricionista', 'descripcion' => 'Especialista en nutrición'],

            // Mentores
            ['nombre' => 'Mentor Familiar', 'descripcion' => 'Mentor para familias'],
            ['nombre' => 'Mentor de Pares', 'descripcion' => 'Mentor de acompañamiento'],

            // Operario
            ['nombre' => 'Operario', 'descripcion' => 'Usuario de soporte y operaciones'],

            // Admin
            ['nombre' => 'Admin', 'descripcion' => 'Administrador del sistema'],
        ]);
    }
}
