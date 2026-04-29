<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('user_google_accounts', function (Blueprint $table) {
            $table->id();

            // Relación con users
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();

            // Datos de Google
            $table->string('google_email', 191)->nullable();

            // Calendario principal donde se crearán eventos (si es null => 'primary')
            $table->string('calendar_id', 191)->nullable();

            //Calendario de disponibilidad (opcional, distinto al principal)
            $table->string('availability_calendar_id', 191)->nullable();
            $table->string('availability_calendar_summary', 191)->nullable();

            // Tokens OAuth
            $table->text('refresh_token');            // necesario para renovar access tokens
            $table->text('access_token')->nullable(); // caché opcional
            $table->timestampTz('token_expires_at')->nullable();

            // Metadatos
            $table->timestampTz('connected_at')->nullable();
            $table->json('scopes')->nullable();

            $table->timestamps();

            // Una cuenta de Google por usuario (ajústalo si permites varias)
            $table->unique('user_id');

            // Índices útiles
            $table->index('calendar_id');
            $table->index('availability_calendar_id');
        });
    }

    public function down(): void {
        Schema::dropIfExists('user_google_accounts');
    }
};
