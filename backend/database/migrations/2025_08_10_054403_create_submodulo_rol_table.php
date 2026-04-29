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
        Schema::create('submodulo_rol', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_submodulo');
            $table->unsignedBigInteger('id_rol');
            $table->timestamps();

            $table->foreign('id_submodulo')->references('id')->on('submodulo')->onDelete('cascade');
            $table->foreign('id_rol')->references('id')->on('rol')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('submodulo_rol');
    }
};
