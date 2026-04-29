<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UsuarioPruebaSeeder extends Seeder
{
    public function run(): void
    {
        // Usuario genérico
        User::create([
            'rol_id'       => 9,
            'nombre'       => 'Usuario',
            'ape_paterno'  => 'Prueba',
            'ape_materno'  => 'Sistema',
            'telefono'     => '999999999',
            'name'         => 'usuarioprueba',
            'email'        => 'prueba@example.com',
            'password'     => Hash::make('123456'),
            'foto_perfil'  => null,
            'estado'       => 1,
        ]);

        // Usuario Operario de prueba
        User::create([
            'rol_id'       => 8,
            'nombre'       => 'Operario',
            'ape_paterno'  => 'Prueba',
            'ape_materno'  => 'Sistema',
            'telefono'     => '988888888',
            'name'         => 'operarioprueba',
            'email'        => 'operario@example.com',
            'password'     => Hash::make('123456'),
            'foto_perfil'  => null,
            'estado'       => 1,
        ]);
    }
}
