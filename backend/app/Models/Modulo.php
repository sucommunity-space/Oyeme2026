<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Modulo extends Model
{
    use HasFactory;

    protected $table = 'modulo';
    protected $fillable = ['nombre', 'icon', 'descripcion'];

    /**
     * Un módulo tiene muchos submódulos.
     */
    public function submodulos()
    {
        return $this->hasMany(Submodulo::class, 'id_modulo');
    }
}
