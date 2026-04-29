<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Apoderado extends Model
{
    use HasFactory;

    protected $table = 'apoderado';

    // Usamos timestamps porque en la migración sí están creados
    public $timestamps = true;

    protected $fillable = [
        'usuario_id',
        'pin_hash',

        // Datos personales
        'tipo_documento',
        'num_documento',
        'fecha_nacimiento',
        'pais',
        'parentesco',
        'region',
        'provincia',
        'distrito',
        'direccion',
        'estado_civil',
        'nivel_educativo',
        'ocupacion',

        // Preferencias
        'preferencia_contacto',
        'modalidad_atencion',
        'idiomas_preferidos',
        'dispositivos_conectividad',
        'franja_horaria_disponible',

        // Consentimientos
        'acepta_terminos',
        'acepta_politica_privacidad',
        'autoriza_datos_salud',
        'permisos_comunicacion',

        // Contacto emergencia
        'contacto_emergencia',
        'parentesco_contacto_emergencia',
        'tel_emergencia',

        // Metadatos
        'tiene_custodia_legal'
    ];

    public function usuario()
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }

    public function pacientes()
    {
        return $this->hasMany(Paciente::class, 'apoderado_id');
    }

    public function asignacionesStaff()
    {
        return $this->hasMany(AsignacionStaff::class, 'apoderado_id');
    }
    
    public function atenciones()
    {
        return $this->hasMany(Atencion::class);
    }

    
    public function tratamientos()
    {
        return $this->hasMany(Tratamiento::class);
    }

    public function recomendaciones()
    {
        return $this->hasMany(Recomendacion::class, 'apoderado_id');
    }
}
