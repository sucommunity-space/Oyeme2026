<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('tca_respuestas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')
                ->constrained('paciente')
                ->cascadeOnDelete();

            // 1. Relación con la comida
            $table->text('p1_como_te_sientes')->nullable();
            $table->enum('p2_evitas_comidas', ['Sí','No'])->nullable();
            $table->text('p2_cuales_evitas')->nullable();
            $table->enum('p3_sueles_comer', ['Sola','Acompañada','Depende del día'])->nullable();
            $table->enum('p4_culpa_despues_comer', ['Nunca','A veces','Casi siempre','Siempre'])->nullable();

            // 2. Imagen corporal y autoestima
            $table->text('p5_espejo')->nullable();
            $table->enum('p6_comparacion_chicas', ['Nunca','Algunas veces','Muchas veces','Siempre'])->nullable();
            $table->enum('p7_cambiar_algo', ['Sí','No'])->nullable();
            $table->text('p7_que_cambiarias')->nullable();
            $table->text('p8_parte_favorita')->nullable();

            // 3. Hábitos y rutinas
            $table->enum('p9_veces_comes', ['1','2','3','Más de 3'])->nullable();
            $table->enum('p10_ejercicio_compensar', ['Nunca','Algunas veces','Muchas veces','Siempre'])->nullable();
            $table->enum('p11_horarios_comida', ['Sí','No','Depende del día'])->nullable();
            $table->enum('p12_saltar_comidas', ['Nunca','Algunas veces','Muchas veces','Siempre'])->nullable();

            // 4. Emociones y estado de ánimo
            $table->text('p13_estado_animo')->nullable();
            $table->enum('p14_estado_animo_comida', ['Nunca','A veces','Casi siempre','Siempre'])->nullable();
            $table->enum('p15_presion_familiar', ['Sí','No','A veces'])->nullable();
            $table->text('p16_tranquilidad_felicidad')->nullable();

            // 5. Apoyo y entorno
            $table->text('p17_con_quien_hablas')->nullable();
            $table->enum('p18_familia_entendimiento', ['Sí','No','A veces'])->nullable();
            $table->enum('p19_amigos_entendimiento', ['Sí','No','Algunos sí, otros no'])->nullable();
            $table->enum('p20_quiere_apoyo', ['Sí','No','No estoy segura'])->nullable();

            $table->timestamps();

            // Un paciente solo puede tener un cuestionario
            $table->unique('paciente_id');
        });
    }

    public function down(): void {
        Schema::dropIfExists('tca_respuestas');
    }
};
