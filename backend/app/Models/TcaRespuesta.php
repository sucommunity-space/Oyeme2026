<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TcaRespuesta extends Model
{
    use HasFactory;

    protected $table = 'tca_respuestas';

    protected $fillable = [
        'paciente_id',

        // 1. Relación con la comida
        'p1_como_te_sientes',
        'p2_evitas_comidas',
        'p2_cuales_evitas',
        'p3_sueles_comer',
        'p4_culpa_despues_comer',

        // 2. Imagen corporal y autoestima
        'p5_espejo',
        'p6_comparacion_chicas',
        'p7_cambiar_algo',
        'p7_que_cambiarias',
        'p8_parte_favorita',

        // 3. Hábitos y rutinas
        'p9_veces_comes',
        'p10_ejercicio_compensar',
        'p11_horarios_comida',
        'p12_saltar_comidas',

        // 4. Emociones y estado de ánimo
        'p13_estado_animo',
        'p14_estado_animo_comida',
        'p15_presion_familiar',
        'p16_tranquilidad_felicidad',

        // 5. Apoyo y entorno
        'p17_con_quien_hablas',
        'p18_familia_entendimiento',
        'p19_amigos_entendimiento',
        'p20_quiere_apoyo',
    ];

    protected $casts = [
        // Relación con la comida
        'p2_evitas_comidas' => 'string',
        'p3_sueles_comer' => 'string',
        'p4_culpa_despues_comer' => 'string',

        // Imagen corporal
        'p6_comparacion_chicas' => 'string',
        'p7_cambiar_algo' => 'string',

        // Hábitos
        'p9_veces_comes' => 'string',
        'p10_ejercicio_compensar' => 'string',
        'p11_horarios_comida' => 'string',
        'p12_saltar_comidas' => 'string',

        // Emociones
        'p14_estado_animo_comida' => 'string',
        'p15_presion_familiar' => 'string',

        // Apoyo y entorno
        'p18_familia_entendimiento' => 'string',
        'p19_amigos_entendimiento' => 'string',
        'p20_quiere_apoyo' => 'string',
    ];

    // Relación: una respuesta pertenece a un paciente
    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }
}
