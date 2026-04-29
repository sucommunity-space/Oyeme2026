<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Operaria extends Model
{
    use HasFactory;

    protected $table = 'operaria';

    protected $fillable = [
        'usuario_id',
        'fecha_nacimiento',
        'tipo_documento',
        'num_documento',
        'pais',
        'region',
        'ciudad',
        'cargo_suc',
        'area_suc',
        'fecha_ingreso',
        'observacion',
    ];

    /**
     * Relación con usuario (1 operaria pertenece a 1 usuario)
     */
    public function usuario()
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
}
