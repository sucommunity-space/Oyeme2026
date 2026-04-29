<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $table = 'users';

    protected $fillable = [
        'rol_id',
        'nombre',
        'ape_paterno',
        'ape_materno',
        'telefono',
        'name',
        'email',
        'password',
        'foto_perfil',
        'estado',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function rol()
    {
        return $this->belongsTo(Rol::class, 'rol_id');
    }

    public function apoderado()
    {
        return $this->hasOne(Apoderado::class, 'usuario_id');
    }

    public function facilitadora()
    {
        return $this->hasOne(Facilitadora::class, 'usuario_id');
    }

    public function mentora()
    {
        return $this->hasOne(Mentora::class, 'usuario_id');
    }
    public function asignacionesComoStaff()
    {
        return $this->hasMany(AsignacionStaff::class, 'facilitadora_usuario_id');
    }
    public function operaria()
    {
        return $this->hasOne(Operaria::class, 'usuario_id');
    }
}
