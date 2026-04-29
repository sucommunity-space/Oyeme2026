<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recomendacion_archivo', function (Blueprint $table) {
            $table->id();

            // Relación con recomendación
            $table->foreignId('recomendacion_id')
                  ->constrained('recomendacion')
                  ->cascadeOnDelete();

            // Metadatos del archivo
            $table->string('nombre_original', 255);
            $table->string('path', 255);
            $table->string('mime_type', 255)->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recomendacion_archivo');
    }
};

