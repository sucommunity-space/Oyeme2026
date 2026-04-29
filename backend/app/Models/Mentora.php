<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Mentora extends Model
{
    use HasFactory;

    protected $table = 'mentora';
    public $timestamps = true;

    protected $fillable = [
        'usuario_id',
        'disponibilidad_id',

        // Perfil y experiencia general
        'relacion_tca',
        'anios_experiencia',
        'tiempo_recuperacion',

        // Áreas de apoyo
        'temas_apoyo',

        // Actividades
        'actividades_ofrecidas',

        // Salvaguarda y acuerdos
        'antecedentes_policiales',
        'formacion_salvaguarda',
        'acuerdo_confidencialidad',
    ];
    public function usuario()
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
    public function recomendaciones()
    {
        return $this->hasMany(Recomendacion::class, 'mentora_id');
    }
}
