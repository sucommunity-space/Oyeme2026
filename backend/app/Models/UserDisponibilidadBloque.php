<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserDisponibilidadBloque extends Model
{
    protected $table = 'user_disponibilidad_bloque';

    protected $fillable = [
        'user_id',
        'dia_semana',    // 0..6 (Dom..Sáb)
        'hora_inicio',   // "HH:MM:SS"
        'hora_fin',      // "HH:MM:SS"
        'tz',
        'activo',
    ];

    public $timestamps = true;

    // Scope útil para filtrar activos
    public function scopeActivos($q)
    {
        return $q->where('activo', true);
    }
}
