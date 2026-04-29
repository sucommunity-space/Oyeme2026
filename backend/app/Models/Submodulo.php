<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Submodulo extends Model
{
    use HasFactory;

    protected $table = 'submodulo';
    protected $fillable = ['id_modulo', 'nombre', 'icon', 'descripcion','ruta'];

    /**
     * Un submódulo pertenece a un módulo.
     */
    public function modulo()
    {
        return $this->belongsTo(Modulo::class, 'id_modulo');
    }

    /**
     * Relación muchos a muchos con Rol.
     */
    public function roles()
    {
        return $this->belongsToMany(
            Rol::class,
            'submodulo_rol',
            'id_submodulo',
            'id_rol'
        );
    }
}
