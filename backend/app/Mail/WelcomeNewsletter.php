<?php

namespace App\Mail;

use App\Models\Newsletter;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class WelcomeNewsletter extends Mailable
{
    use Queueable, SerializesModels;

    public $subscriber;

    public function __construct(Newsletter $subscriber)
    {
        $this->subscriber = $subscriber;
    }

    public function build()
    {
        return $this->subject('Bienvenido a Oyeme 🎧')
            ->html("
            <html>
                <body style='font-family: Arial, sans-serif; color:#423532; background:#f9f9f9; padding:30px;'>
                    <div style='max-width:600px; margin:auto; background:#ffffff; border-radius:12px; padding:30px; box-shadow:0 6px 20px rgba(0,0,0,.08);'>

                        <!-- Logo -->
                        <div style='text-align:center; margin-bottom:20px;'>
                            <img src='https://oyeme.pe/img/logo%20original.png' alt='Oyeme Logo' style='max-width:150px;'>
                        </div>

                        <!-- Encabezado -->
                        <h2 style='color:#4ABEA6; text-align:center; font-size:24px; margin-bottom:20px;'>
                            ¡Hola " . $this->subscriber->email . "!
                        </h2>

                        <!-- Cuerpo -->
                        <p style='font-size:16px; line-height:1.6; text-align:center; margin-bottom:25px;'>
                            Gracias por unirte al <strong>newsletter de Oyeme</strong>.  
                            Desde ahora recibirás <span style='color:#FEA486;'>novedades, actualizaciones y contenidos exclusivos 🎶</span>.
                        </p>

                        <!-- Botón CTA -->
                        <div style='text-align:center; margin:30px 0;'>
                            <a href='https://oyeme.pe'
                               style='display:inline-block; padding:14px 28px; background:#FEA486; color:#ffffff;
                                      text-decoration:none; font-weight:bold; border-radius:8px; box-shadow:0 4px 10px rgba(0,0,0,.1);'>
                                Visítanos en Oyeme
                            </a>
                        </div>

                        <!-- Separador -->
                        <hr style='margin:30px 0; border:none; border-top:1px solid #eee;'>

                        <!-- Footer -->
                        <p style='font-size:12px; color:#888; text-align:center; line-height:1.4;'>
                            Recibes este correo porque te suscribiste en <strong>Oyeme</strong>. <br>
                            Si no fuiste tú, simplemente ignora este mensaje.
                        </p>
                    </div>
                </body>
            </html>
        ");
    }
}
