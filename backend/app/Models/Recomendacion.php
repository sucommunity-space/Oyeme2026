<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Recomendacion extends Model
{
    use HasFactory;

    protected $table = 'recomendacion';

    protected $with = ['archivos'];
    protected $fillable = [
        'paciente_id',
        'apoderado_id',
        'mentora_id',
        'recomendacion',
        'categoria',
        'prioridad',
    ];

    protected $casts = [
        'categoria' => 'string',
        'prioridad' => 'string',
    ];

    // Relaciones
    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }

    public function apoderado()
    {
        return $this->belongsTo(Apoderado::class, 'apoderado_id');
    }

    public function mentora()
    {
        return $this->belongsTo(Mentora::class, 'mentora_id');
    }

    public function archivos()
    {
        return $this->hasMany(RecomendacionArchivo::class, 'recomendacion_id');
    }
}
