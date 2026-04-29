<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Atencion extends Model
{
    use HasFactory;

    protected $table = 'atencion';

    // En Atencion.php
    protected $with = ['archivos'];
    protected $fillable = [
        'paciente_id',
        'apoderado_id',
        'facilitadora_id',
        'fecha_atencion',
        'tipo_atencion',
        'duracion_minutos',
        'estado',
        'observaciones',
    ];

    /* Relaciones */
    public function paciente()
    {
        return $this->belongsTo(Paciente::class);
    }

    public function apoderado()
    {
        return $this->belongsTo(Apoderado::class);
    }

    public function facilitadora()
    {
        return $this->belongsTo(Facilitadora::class);
    }

    public function archivos()
    {
        return $this->hasMany(AtencionArchivo::class);
    }
}
