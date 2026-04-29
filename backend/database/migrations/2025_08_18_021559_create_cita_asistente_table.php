<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('cita_asistente', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cita_id');

            // quién es (opcional, solo informativo)
            $table->enum('tipo', ['paciente','apoderado','extra'])->nullable();
            $table->string('nombre', 150)->nullable();

            // correo al que se enviará la invitación/Meet
            $table->string('email', 190);

            // si este es el correo elegido como contacto principal para la cita
            $table->boolean('es_contacto_principal')->default(false);

            // estado de respuesta según Google (si lo deseas usar más adelante)
            $table->string('google_response', 20)->nullable(); // accepted|declined|tentative|needsAction
            $table->timestamp('invited_at')->nullable();

            $table->timestamps();

            $table->foreign('cita_id')->references('id')->on('cita')->cascadeOnDelete();
            $table->unique(['cita_id','email']);
            $table->index('email');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cita_asistente');
    }
};
