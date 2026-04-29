<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Facilitadora extends Model
{
    use HasFactory;

    protected $table = 'facilitadora';
    public $timestamps = true; // porque la tabla tiene created_at y updated_at

    protected $fillable = [
        'usuario_id',
        'disponibilidad_id',

        // Identidad profesional
        'tipo_documento',
        'num_documento',
        'fecha_nacimiento',
        'pais',
        'region',
        'ciudad',
        'direccion_consulta',

        // Datos profesionales
        'colegiatura_numero',
        'colegiatura_entidad',
        'colegiatura_vigencia',
        'especialidad',
        'anios_experiencia',
        'experiencia_tca_anios',
        'idiomas_atencion',

        // Especialización y enfoques
        'poblacion_objetivo',
        'modelos_enfoques',
        'ambitos_complementarios',
        'formacion_tca',
        'enfoques_plan_alimentario',

        // Operación
        'modalidad_atencion',
        'metodos_pago',
        'documentos_respaldo',
        'seguro_responsabilidad',
        'supervision_clinica',

        // Protocolos
        'manejo_riesgo',
        'criterios_derivacion_urgente',
        'experiencia_refeeding',
        'dietas_no_maneja',
        'acepta_politica_salvaguarda',
        'consentimiento_telepsicologia',
    ];

    public function usuario()
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
    public function atenciones()
    {
        return $this->hasMany(Atencion::class);
    }

    public function tratamientos()
    {
        return $this->hasMany(Tratamiento::class);
    }
}
