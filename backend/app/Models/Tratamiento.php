<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tratamiento extends Model
{
    use HasFactory;

    protected $table = 'tratamiento';

    protected $fillable = [
        'paciente_id',
        'apoderado_id',
        'facilitadora_id',
        'fecha_inicio',
        'diagnostico',
        'objetivos',
        'intervenciones',
        'frecuencia',
        'semanas',
        'responsable_nombre',
        'medicacion',
        'prioridad',
        'seguimiento',
        'recomendaciones',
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
}
