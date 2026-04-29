<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserGoogleAccount extends Model
{
    protected $table = 'user_google_accounts';

    protected $fillable = [
        'user_id',
        'google_email',

        // calendario donde se crean eventos (si es null => 'primary')
        'calendar_id',

        //NUEVOS: calendario usado para disponibilidad
        'availability_calendar_id',
        'availability_calendar_summary',

        // tokens OAuth
        'refresh_token',
        'access_token',
        'token_expires_at',

        // metadatos
        'connected_at',
        'scopes',
    ];

    protected $casts = [
        'scopes'           => 'array',
        'token_expires_at' => 'datetime',
        'connected_at'     => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /** Devuelve el calendario “efectivo” para crear eventos (primary si no hay uno elegido) */
    public function getEffectiveCalendarId(): string
    {
        return $this->calendar_id ?: 'primary';
    }

    /** ¿Tiene calendario de disponibilidad configurado? */
    public function hasAvailabilityCalendar(): bool
    {
        return !empty($this->availability_calendar_id);
    }
}
