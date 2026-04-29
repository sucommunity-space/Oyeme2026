<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('tratamiento', function (Blueprint $table) {
            $table->id();

            $table->foreignId('paciente_id')->nullable()
                ->constrained('paciente')->cascadeOnDelete();
            $table->foreignId('apoderado_id')->nullable()
                ->constrained('apoderado')->cascadeOnDelete();
            $table->foreignId('facilitadora_id')
                ->constrained('facilitadora')->cascadeOnDelete();

            $table->date('fecha_inicio');
            $table->string('diagnostico');
            $table->text('objetivos');
            $table->text('intervenciones')->nullable();
            $table->enum('frecuencia', ['1 vez/semana','2 veces/semana','Quincenal','Mensual'])->default('1 vez/semana');
            $table->unsignedSmallInteger('semanas')->default(8);
            $table->string('responsable_nombre')->nullable();
            $table->text('medicacion')->nullable();
            $table->enum('prioridad', ['alta','media','baja'])->default('media');
            $table->text('seguimiento')->nullable();
            $table->text('recomendaciones')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('tratamientos');
    }
};
