<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        
        // Middleware para API stateful con Sanctum
        $middleware->statefulApi();

        // Evitar CSRF en rutas API
        $middleware->validateCsrfTokens(except: [
            'api/*',
            'login',
            'logout',
            'register',
            'sanctum/csrf-cookie'
        ]);

        // Alias para middleware personalizados
        $middleware->alias([
            'verified' => \App\Http\Middleware\EnsureEmailIsVerified::class,
            'submodulo.access' => \App\Http\Middleware\SubmoduloAccess::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
