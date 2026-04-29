<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('atencion_archivo', function (Blueprint $table) {
            $table->id();
            $table->foreignId('atencion_id')
                ->constrained('atencion')->cascadeOnDelete();

            $table->string('nombre_original');
            $table->string('path');  // ruta en storage
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('atencion_archivos');
    }
};
