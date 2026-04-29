<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('user_disponibilidad_bloque', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');      // profesional (users.id)
            $table->tinyInteger('dia_semana');          // 0=Dom, 1=Lun, ... 6=Sáb
            $table->time('hora_inicio');
            $table->time('hora_fin');
            $table->string('tz', 64)->default('America/Lima');
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->index(['user_id','dia_semana']);
            $table->unique(['user_id','dia_semana','hora_inicio','hora_fin'], 'uniq_bloque_semana');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_disponibilidad_bloque');
    }
};
