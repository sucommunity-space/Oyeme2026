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
        Schema::create('operaria', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id');
            $table->date('fecha_nacimiento')->nullable();
            $table->string('tipo_documento', 50)->nullable();
            $table->string('num_documento', 20)->nullable();
            $table->string('pais', 100)->nullable();
            $table->string('region', 100)->nullable();
            $table->string('ciudad', 100)->nullable();
            $table->string('cargo_suc', 100)->nullable();
            $table->string('area_suc', 100)->nullable();
            $table->date('fecha_ingreso')->nullable();
            $table->text('observacion')->nullable();
            $table->timestamps();

            $table->foreign('usuario_id')->references('id')->on('users')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('operaria');
    }
};
