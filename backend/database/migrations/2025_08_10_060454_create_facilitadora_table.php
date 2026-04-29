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
        Schema::create('facilitadora', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id');
            $table->unsignedBigInteger('disponibilidad_id')->nullable();

            // Identidad profesional
            $table->string('tipo_documento', 50)->nullable();
            $table->string('num_documento', 20)->nullable();
            $table->date('fecha_nacimiento')->nullable();
            $table->string('pais', 100)->nullable();
            $table->string('region', 100)->nullable();
            $table->string('ciudad', 100)->nullable();
            $table->string('direccion_consulta', 255)->nullable();

            // Datos profesionales
            $table->string('colegiatura_numero', 50)->nullable();
            $table->string('colegiatura_entidad', 100)->nullable();
            $table->date('colegiatura_vigencia')->nullable();
            $table->enum('especialidad', [
                'General',
                'Pediatría',
                'Psiquiatría',
                'Medicina General',
                'Endocrinología',
                'Nutrición clínica',
                'Nutrición pediátrica',
                'Nutrición deportiva',
                'Psicología',
                'Terapia'
            ])->nullable();
            $table->integer('anios_experiencia')->default(0);
            $table->integer('experiencia_tca_anios')->default(0);
            $table->set('idiomas_atencion', ['Español','Inglés','Quechua','Otro'])->nullable();

            // Especialización y enfoques
            $table->set('poblacion_objetivo', ['Adolescentes','Familias','Adultos'])->nullable();
            $table->set('modelos_enfoques', ['FBT/Maudsley','CBT-E','DBT','ACT','Psicoeducación','Terapia familiar'])->nullable();
            $table->set('ambitos_complementarios', ['Trauma','Ansiedad','Depresión','TOC','Imagen corporal'])->nullable();
            $table->set('formacion_tca', ['CBT-E Nutricional','FBT soporte','Renutrición segura','Educación alimentaria'])->nullable();
            $table->set('enfoques_plan_alimentario', ['Intercambios','Platos modelo','Exposición alimentaria','Trabajo con familia'])->nullable();

            // Operación
            $table->set('modalidad_atencion', ['Online','Presencial','Mixta'])->nullable();
            $table->set('metodos_pago', ['Tarjeta','Transferencia','Yape/Plin','Efectivo'])->nullable();
            $table->text('documentos_respaldo')->nullable();
            $table->boolean('seguro_responsabilidad')->nullable();
            $table->boolean('supervision_clinica')->nullable();

            // Protocolos
            $table->set('manejo_riesgo', ['Ideación autolesiva','Bajo IMC','Síncope/hipotensión','Compensación/abuso de sustancias'])->nullable();
            $table->set('criterios_derivacion_urgente', ['IMC muy bajo','Bradicardia/hipotensión','Síncope','Deshidratación severa','Compensación grave'])->nullable();
            $table->boolean('experiencia_refeeding')->nullable();
            $table->text('dietas_no_maneja')->nullable();
            $table->boolean('acepta_politica_salvaguarda')->nullable();
            $table->boolean('consentimiento_telepsicologia')->nullable();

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
        Schema::dropIfExists('facilitadora');
    }
};
