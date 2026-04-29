<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cita extends Model
{
    protected $table = 'cita';

    protected $fillable = [
        'apoderado_id',
        'paciente_id',
        'profesional_id',
        'fecha',
        'hora_inicio',
        'hora_fin',
        'tz',
        'motivo',
        'estado',
        'google_event_id',
        'meet_link',
        'calendar_id',
        'agendado_por',
        'agendado_por_usuario_id',
        'agendado_por_paciente_id',
        'agendado_por_nombre',
    ];
}
