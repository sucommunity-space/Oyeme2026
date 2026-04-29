<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('cita', function (Blueprint $table) {
            $table->id();

            // relaciones (paciente es opcional si agenda el apoderado)
            $table->unsignedBigInteger('paciente_id')->nullable();
            $table->unsignedBigInteger('profesional_id'); // users.id (Terapeuta/Médico/etc)
            $table->unsignedBigInteger('apoderado_id')->nullable(); // nuevo: dueño cuando agenda el apoderado

            // agenda local
            $table->date('fecha');
            $table->time('hora_inicio');
            $table->time('hora_fin')->nullable();
            $table->string('tz', 64)->default('America/Lima');

            // info
            $table->text('motivo')->nullable();
            $table->string('estado', 30)->default('programada'); // programada|cancelada|realizada|no_asistio

            // autoría (quién agendó)
            $table->enum('agendado_por', ['apoderado','paciente'])->nullable();
            $table->unsignedBigInteger('agendado_por_usuario_id')->nullable();
            $table->unsignedBigInteger('agendado_por_paciente_id')->nullable();
            $table->string('agendado_por_nombre', 150)->nullable();

            // integración Google
            $table->string('google_event_id', 255)->nullable();
            $table->string('meet_link', 500)->nullable();
            $table->string('calendar_id', 255)->nullable(); // 'primary' por defecto

            $table->timestamps();

            // FKs principales
            $table->foreign('paciente_id')->references('id')->on('paciente')->cascadeOnDelete();
            $table->foreign('profesional_id')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('apoderado_id')->references('id')->on('apoderado')->onDelete('set null');

            // FKs de autoría (nullable -> SET NULL al borrar)
            $table->foreign('agendado_por_usuario_id')
                  ->references('id')->on('users')
                  ->onDelete('set null');
            $table->foreign('agendado_por_paciente_id')
                  ->references('id')->on('paciente')
                  ->onDelete('set null');

            // índices útiles
            $table->index(['profesional_id','fecha']);
            $table->index(['paciente_id','fecha']);
            $table->index(['apoderado_id','fecha']); // nuevo
            $table->index('google_event_id');

            // índices de autoría
            $table->index('agendado_por');
            $table->index('agendado_por_usuario_id');
            $table->index('agendado_por_paciente_id');
        });
    }

    public function down(): void {
        Schema::dropIfExists('cita');
    }
};
