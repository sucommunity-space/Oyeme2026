<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Rol extends Model
{
    use HasFactory;

    protected $table = 'rol';
    protected $fillable = ['nombre', 'descripcion'];
    public $timestamps = false;

    /**
     * Un rol puede tener muchos usuarios.
     */
    public function usuarios()
    {
        return $this->hasMany(User::class, 'rol_id');
    }

    /**
     * Relación muchos a muchos con Submodulo.
     */
    public function submodulos()
    {
        return $this->belongsToMany(
            Submodulo::class,
            'submodulo_rol',
            'id_rol',
            'id_submodulo'
        );
    }
}
