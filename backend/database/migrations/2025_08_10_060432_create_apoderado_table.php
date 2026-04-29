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
        Schema::create('apoderado', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id');
            // Seguridad
            $table->string('pin_hash', 255);

            // Datos personales (mínimos requeridos en registro)
            $table->enum('tipo_documento', ['DNI', 'CE', 'Pasaporte']);
            $table->string('num_documento', 20);
            $table->date('fecha_nacimiento');
            $table->enum('pais', ['Perú', 'Otro']);
            $table->enum('parentesco', ['Madre', 'Padre', 'Tutor legal', 'Otro']);

            // Datos personales adicionales (opcionales)
            $table->string('region', 100)->nullable();
            $table->string('provincia', 100)->nullable();
            $table->string('distrito', 100)->nullable();
            $table->string('direccion', 255)->nullable();
            $table->enum('estado_civil', [
                'Soltero/a',
                'Casado/a',
                'Conviviente',
                'Separado/a',
                'Divorciado/a',
                'Viudo/a'
            ])->nullable();
            $table->enum('nivel_educativo', [
                'Secundaria',
                'Técnico',
                'Universitario',
                'Postgrado',
                'Otro'
            ])->nullable();
            $table->string('ocupacion', 100)->nullable();

            // Preferencias
            $table->enum('preferencia_contacto', ['WhatsApp', 'Llamada', 'Email']);
            $table->enum('modalidad_atencion', ['Online', 'Presencial', 'Mixta'])->nullable();
            $table->set('idiomas_preferidos', ['Español', 'Inglés', 'Quechua', 'Otro']);
            $table->set('dispositivos_conectividad', ['Smartphone', 'Laptop/PC', 'Internet estable', 'Cámara/Micrófono'])->nullable();
            $table->set('franja_horaria_disponible', ['Lun–Vie Mañana', 'Lun–Vie Tarde', 'Lun–Vie Noche', 'Sábados', 'Domingos'])->nullable();

            // Consentimientos y legales
            $table->boolean('acepta_terminos');
            $table->boolean('acepta_politica_privacidad');
            $table->boolean('autoriza_datos_salud');
            $table->set('permisos_comunicacion', ['Recordatorios', 'Material educativo', 'Encuestas']);

            // Contacto de emergencia
            $table->string('contacto_emergencia', 150)->nullable();
            $table->string('parentesco_contacto_emergencia', 100)->nullable();
            $table->string('tel_emergencia', 20)->nullable();

            // Metadatos
            $table->boolean('tiene_custodia_legal')->nullable();
            $table->timestamps();

            // Claves foráneas
            $table->foreign('usuario_id')
                ->references('id')->on('users')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('apoderado');
    }
};
