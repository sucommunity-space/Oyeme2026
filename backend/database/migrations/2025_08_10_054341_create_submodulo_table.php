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
        Schema::create('submodulo', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_modulo');
            $table->string('nombre', 100);
            $table->text('icon')->nullable();
            $table->text('descripcion')->nullable();
            $table->string('ruta', 255)->nullable();
            $table->timestamps();

            $table->foreign('id_modulo')
                  ->references('id')
                  ->on('modulo')
                  ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('submodulo');
    }
};
