<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class UsuariosStaffSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            'Médico'          => 4, 
            'Terapeuta'       => 3,
            'Nutricionista'   => 5,
            'Mentor Familiar' => 6,
            'Mentor de Pares' => 7,
        ];

        foreach ($roles as $nombreRol => $rolId) {
            for ($i = 1; $i <= 3; $i++) {
                DB::table('users')->insert([
                    'rol_id'      => $rolId,
                    'name'    => strtolower(str_replace(' ', '_', $nombreRol)) . "_{$i}",
                    'nombre'      => "{$nombreRol} {$i}",
                    'ape_paterno' => "ApellidoP{$i}",
                    'ape_materno' => "ApellidoM{$i}",
                    'telefono'    => "90000000{$i}",
                    'email'       => strtolower(str_replace(' ', '_', $nombreRol)) . "_{$i}@example.com",
                    'password'    => Hash::make('123456'),
                    'foto_perfil' => null,
                    'estado'      => 1,
                ]);
            }
        }
    }
}
