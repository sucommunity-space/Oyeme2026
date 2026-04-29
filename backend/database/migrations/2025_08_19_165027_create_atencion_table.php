<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('atencion', function (Blueprint $table) {
            $table->id();

            $table->foreignId('paciente_id')->nullable()
                ->constrained('paciente')->cascadeOnDelete();
            $table->foreignId('apoderado_id')->nullable()
                ->constrained('apoderado')->cascadeOnDelete();
            $table->foreignId('facilitadora_id')
                ->constrained('facilitadora')->cascadeOnDelete();

            $table->dateTime('fecha_atencion');
            $table->enum('tipo_atencion', ['consulta','seguimiento','emergencia'])->default('consulta');
            $table->unsignedSmallInteger('duracion_minutos')->default(45);
            $table->enum('estado', ['pendiente','en_progreso','completada','cancelada'])->default('pendiente');
            $table->text('observaciones')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('atenciones');
    }
};
