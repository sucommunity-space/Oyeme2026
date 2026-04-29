<?php

namespace App\Http\Controllers;

use App\Models\Newsletter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use App\Mail\WelcomeNewsletter;

class NewsletterController extends Controller
{
    // Guardar un suscriptor
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'email' => 'required|email',
            ]);

            // Si ya existe, lo recuperamos
            $subscriber = Newsletter::firstOrCreate(
                ['email' => $validated['email']]
            );

            // Mandar correo de bienvenida (siempre, aunque ya estuviera)
            Mail::to($subscriber->email)->send(new WelcomeNewsletter($subscriber));

            $mensaje = $subscriber->wasRecentlyCreated
                ? '¡Gracias por suscribirte a Oyeme! 🎶'
                : 'Ya estabas suscrito, pero te reenviamos el correo de bienvenida 📩';

            return response()->json([
                'message' => $mensaje,
                'data' => $subscriber
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'El correo ingresado no es válido ❌',
                'errors' => $e->errors()
            ], 422);
        }
    }

    // Listar suscriptores
    public function index()
    {
        return Newsletter::latest()->get();
    }
}
