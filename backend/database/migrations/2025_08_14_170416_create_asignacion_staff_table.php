<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('asignacion_staff', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('apoderado_id'); // referencia a apoderado
            $table->enum('categoria', [
                'Médico',
                'Terapeuta',
                'Nutricionista',
                'Mentor Familiar',
                'Mentor de Pares'
            ]);
            $table->unsignedBigInteger('facilitadora_usuario_id'); // usuario.id de la facilitadora o mentora
            $table->timestamps();

            $table->foreign('apoderado_id')
                  ->references('id')->on('apoderado')
                  ->onDelete('cascade');

            $table->foreign('facilitadora_usuario_id')
                  ->references('id')->on('users')
                  ->onDelete('restrict');

            // Un apoderado solo puede tener 1 asignación por categoría
            $table->unique(['apoderado_id', 'categoria']);
        });
    }

    public function down(): void {
        Schema::dropIfExists('asignacion_staff');
    }
};
