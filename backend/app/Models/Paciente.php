<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Paciente extends Model
{
    use HasFactory;

    protected $table = 'paciente';

    public $timestamps = true;

    protected $fillable = [
        'apoderado_id',

        // Cuenta / contacto
        'email',
        'telefono',
        'preferencia_contacto',
        'idiomas_preferidos',

        // Datos personales
        'nombre',
        'apellido_paterno',
        'apellido_materno',
        'fecha_nacimiento',
        'tipo_documento',
        'num_documento',
        'pais',
        'region',
        'provincia',
        'distrito',
        'direccion',
        'colegio',
        'anio_escolar',

        // Preferencias y disponibilidad
        'franja_horaria_disponible',
        'modalidad_atencion',
        'dispositivos_conectividad',

        // Bienestar
        'preferencia_profesional',
        'objetivos_personales',

        // Salud y TCA
        'diagnostico_tca',
        'fecha_diagnostico',
        'estado_actual',
        'profesionales_actuales',
        'tratamientos_previos',
        'medicacion_actual',
        'comorbilidades',
        'alergias',
        'situaciones_riesgo',
        'observaciones_salud',

        // Consentimientos
        'consentimiento_adolescente',
        'autorizacion_compartir_info',
    ];

    public function apoderado()
    {
        return $this->belongsTo(Apoderado::class, 'apoderado_id');
    }

    public function tcaRespuestas()
    {
        return $this->hasMany(TcaRespuesta::class, 'paciente_id');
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
        return $this->hasMany(Recomendacion::class, 'paciente_id');
    }
}
