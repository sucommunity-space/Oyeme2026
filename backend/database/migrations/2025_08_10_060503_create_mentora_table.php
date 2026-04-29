<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('mentora', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id');
            $table->unsignedBigInteger('disponibilidad_id')->nullable();

            // Perfil y experiencia general
            $table->set('relacion_tca', [
                'Padre/madre de hija con TCA',
                'Familiar cercano',
                'Superación de TCA',
                'Voluntariado/acompañamiento',
                'Otra'
            ])->nullable();

            $table->integer('anios_experiencia')->nullable(); // experiencia en familias o personal
            $table->enum('tiempo_recuperacion', ['≥ 2 años','1–2 años','< 1 año'])->nullable();

            // Áreas de apoyo
            $table->set('temas_apoyo', [
                'Acompañamiento emocional',
                'Límites y comunicación',
                'Coordinación con profesionales',
                'Red de apoyo',
                'Acompañamiento entre pares',
                'Hábitos saludables',
                'Imagen corporal',
                'Manejo de ansiedad',
                'Reducción de disparadores'
            ])->nullable();

            // Actividades
            $table->set('actividades_ofrecidas', [
                'Charlas grupales',
                'Acompañamiento 1:1',
                'Talleres',
                'Seguimiento por chat'
            ])->nullable();

            // Salvaguarda y acuerdos
            $table->boolean('antecedentes_policiales')->nullable();      // Autorizó verificación
            $table->boolean('formacion_salvaguarda')->nullable();        // Sí/No
            $table->boolean('acuerdo_confidencialidad')->nullable();     // Acepto/No

            // Metadatos
            $table->timestamps();

            // Relaciones
            $table->foreign('usuario_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('disponibilidad_id')->references('id')->on('disponibilidad')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mentora');
    }
};
