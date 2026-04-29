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
        Schema::create('paciente', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('apoderado_id');

            // Cuenta / contacto (mínimos requeridos en registro)
            $table->string('email', 150);
            $table->string('telefono', 20);
            $table->enum('preferencia_contacto', ['WhatsApp','Llamada','Email']);
            $table->set('idiomas_preferidos', ['Español','Inglés','Quechua','Otro']);

            // Datos personales (mínimos requeridos en registro)
            $table->string('nombre', 150);
            $table->string('apellido_paterno', 100);
            $table->string('apellido_materno', 100);
            $table->date('fecha_nacimiento');
            $table->enum('tipo_documento', ['DNI','CE','Pasaporte']);
            $table->string('num_documento', 20);
            $table->enum('pais', ['Perú','Otro']);

            // Datos personales adicionales (opcionales)
            $table->string('region', 100)->nullable();
            $table->string('provincia', 100)->nullable();
            $table->string('distrito', 100)->nullable();
            $table->string('direccion', 255)->nullable();
            $table->string('colegio', 150)->nullable();
            $table->enum('anio_escolar', ['1°','2°','3°','4°','5°'])->nullable();

            // Preferencias y disponibilidad
            $table->set('franja_horaria_disponible', ['Lun–Vie Mañana','Lun–Vie Tarde','Lun–Vie Noche','Sábados','Domingos'])->nullable();
            $table->enum('modalidad_atencion', ['Online','Presencial','Mixta'])->nullable();
            $table->set('dispositivos_conectividad', ['Smartphone','Laptop/PC','Internet estable','Cámara/Micrófono'])->nullable();

            // Bienestar
            $table->set('preferencia_profesional', ['Mujer','Experta en FBT/Maudsley','Experta en CBT-E','Disponibilidad fines de semana'])->nullable();
            $table->text('objetivos_personales')->nullable();

            // Salud y TCA (opcionales)
            $table->enum('diagnostico_tca', ['Anorexia nerviosa','Bulimia nerviosa','Trastorno por atracón','Otro/En evaluación'])->nullable();
            $table->date('fecha_diagnostico')->nullable();
            $table->enum('estado_actual', ['En evaluación','En tratamiento','Recaída','En remisión/alta'])->nullable();
            $table->set('profesionales_actuales', ['Psicóloga','Médica','Nutricionista','Otra'])->nullable();
            $table->set('tratamientos_previos', ['Psicoterapia','Hospitalización/Day hospital','Farmacoterapia','Plan nutricional'])->nullable();
            $table->text('medicacion_actual')->nullable();
            $table->set('comorbilidades', ['Ansiedad','Depresión','TOC','Trastorno del ánimo','Otro'])->nullable();
            $table->text('alergias')->nullable();
            $table->set('situaciones_riesgo', ['Restricción severa','Purga/Vómitos','Uso de laxantes/diuréticos','Atracones','Mareo/Síncope','Ideas autolesivas'])->nullable();
            $table->text('observaciones_salud')->nullable();

            // Consentimientos
            $table->boolean('consentimiento_adolescente'); // obligatorio en registro
            $table->boolean('autorizacion_compartir_info')->nullable();

            // Metadatos
            $table->timestamps();

            // Clave foránea
            $table->foreign('apoderado_id')->references('id')->on('apoderado')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('paciente');
    }
};
