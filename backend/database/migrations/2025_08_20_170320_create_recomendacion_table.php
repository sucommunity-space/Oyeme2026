<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recomendacion', function (Blueprint $table) {
            $table->id();

            // Relaciones
            $table->foreignId('paciente_id')
                  ->nullable()
                  ->constrained('paciente')
                  ->nullOnDelete();

            $table->foreignId('apoderado_id')
                  ->nullable()
                  ->constrained('apoderado')
                  ->nullOnDelete();

            $table->foreignId('mentora_id')
                  ->constrained('mentora')
                  ->cascadeOnDelete();

            // Campos del formulario
            $table->text('recomendacion');
            $table->enum('categoria', ['nutricion', 'psicologia', 'actividad', 'otros']);
            $table->enum('prioridad', ['alta', 'media', 'baja'])->default('media');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recomendacion');
    }
};

