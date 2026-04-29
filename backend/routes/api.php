<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\PerfilController;
use App\Http\Controllers\Accesos\ModuloController;
use App\Http\Controllers\Plataforma\ConsultaAprobacionController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Http\Controllers\NewsletterController;
//Modulo de citas
use App\Http\Controllers\Citas\CuestionarioController;
use App\Http\Controllers\Citas\StaffController;
use App\Http\Controllers\Citas\GoogleOauthController;
use App\Http\Controllers\Citas\CalendariosController;
use App\Http\Controllers\Citas\DisponibilidadController;
use App\Http\Controllers\Citas\CitaController;
use App\Http\Controllers\Citas\CitaAsistidaController;
use App\Http\Controllers\Citas\CitaAsistidaLookupController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\Plataforma\MiembroController;

//Modulo de configuracion
use App\Http\Controllers\Configuraciones\UserController;

//Retroalimentacion
use App\Http\Controllers\Retroalimentacion\RetroalimentacionController;
use App\Http\Controllers\Retroalimentacion\RepositorioStaffController;

//Modulo de atencion
use App\Http\Controllers\Atencion\AtencionController;
use App\Http\Controllers\Atencion\TratamientoController;
use App\Http\Controllers\Atencion\RecomendacionController;
use App\Http\Controllers\Atencion\PacientesController;

// Ruta para obtener usuario autenticado
Route::middleware(['auth:sanctum'])->get('/user', function (Request $request) {
    return $request->user();
});

// Ruta para verificar que la API está activa
Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});

// Rutas públicas (sin autenticación)
Route::post('/register', [RegisteredUserController::class, 'store']);
Route::post('/login', [AuthenticatedSessionController::class, 'store']);

// Rutas protegidas (requieren autenticación Sanctum)
Route::middleware(['auth:sanctum', 'submodulo.access'])->group(function () {
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy']);
    Route::get('/menu-lateral', [ModuloController::class, 'menuLateral']);

    Route::get('/consulta-aprobacion', [ConsultaAprobacionController::class, 'index']);
    Route::patch('/consulta-aprobacion/{id}/cambiar-estado', [ConsultaAprobacionController::class, 'cambiarEstado']);

    Route::get('/perfiles', [PerfilController::class, 'index']);
    Route::post('/perfiles/validar-pin', [PerfilController::class, 'validarPin']);

    //Submodulo staff
    Route::get('/staff/opciones', [StaffController::class, 'opciones']);
    Route::get('/staff/asignacion', [StaffController::class, 'verAsignacion']);
    Route::post('/staff/asignacion', [StaffController::class, 'guardarAsignacion']);

    //Submodulo Test
    // dentro de tu grupo de rutas protegidas
    Route::get('/cuestionario/{paciente}', [CuestionarioController::class, 'showByPaciente']);

    Route::get('/cuestionario', [CuestionarioController::class, 'show']);
    Route::post('/cuestionario', [CuestionarioController::class, 'store']);



    // NUEVA: Staff permitido según Perfil-Activo (apoderado o paciente)
    Route::get('/staff/permitidos', function (Request $request) {
        $perfil = trim((string) $request->header('Perfil-Activo', ''));
        $user   = $request->user();

        // Determinar apoderado_id de referencia
        $apoderadoId = null;

        if ($perfil === 'apoderado') {
            // Usuario actual -> apoderado.id
            if (Schema::hasTable('apoderado') && Schema::hasColumn('apoderado', 'usuario_id')) {
                $apoderadoId = DB::table('apoderado')->where('usuario_id', $user?->id)->value('id');
            }
        } elseif (ctype_digit($perfil)) {
            // Perfil es paciente numérico -> resolver su apoderado
            $pacId = (int) $perfil;
            if (Schema::hasTable('paciente') && Schema::hasColumn('paciente', 'apoderado_id')) {
                $apoderadoId = DB::table('paciente')->where('id', $pacId)->value('apoderado_id');
            }
        } elseif (str_starts_with($perfil, 'paciente:')) {
            // Compat si algún cliente manda "paciente:<id>"
            $pacId = (int) substr($perfil, strlen('paciente:'));
            if ($pacId > 0 && Schema::hasTable('paciente') && Schema::hasColumn('paciente', 'apoderado_id')) {
                $apoderadoId = DB::table('paciente')->where('id', $pacId)->value('apoderado_id');
            }
        }

        if (!$apoderadoId) {
            // Fallback: sin contexto claro, reusar /staff/opciones
            try {
                $sub = Request::create('/api/staff/opciones', 'GET');
                if ($auth = $request->header('Authorization')) {
                    $sub->headers->set('Authorization', $auth);
                }
                $resp = app()->handle($sub);
                return response($resp->getContent(), $resp->getStatusCode())
                    ->withHeaders($resp->headers->all());
            } catch (\Throwable $e) {
                return response()->json([], 200);
            }
        }

        // Sacar profesionales asignados al apoderado
        // Tabla: asignacion_staff(apoderado_id, facilitadora_usuario_id)
        if (
            !Schema::hasTable('asignacion_staff') ||
            !Schema::hasColumn('asignacion_staff', 'apoderado_id') ||
            !Schema::hasColumn('asignacion_staff', 'facilitadora_usuario_id')
        ) {
            return response()->json([], 200);
        }

        $staffIds = DB::table('asignacion_staff')
            ->where('apoderado_id', $apoderadoId)
            ->pluck('facilitadora_usuario_id')
            ->unique()
            ->values();

        if ($staffIds->isEmpty()) {
            return response()->json([], 200);
        }

        // Detalle desde users
        if (!Schema::hasTable('users') || !Schema::hasColumn('users', 'id')) {
            return response()->json($staffIds->map(fn($id) => ['id' => $id])->all(), 200);
        }

        $cols = Schema::getColumnListing('users');
        $nombreCols = collect(['nombre', 'nombre_completo', 'fullname', 'name'])
            ->first(fn($c) => in_array($c, $cols, true));
        $emailCol = in_array('email', $cols, true) ? 'email' : null;

        $rows = DB::table('users')->whereIn('id', $staffIds)->get();

        $out = $rows->map(function ($r) use ($nombreCols, $emailCol) {
            return [
                'id'     => $r->id,
                'nombre' => $nombreCols ? ($r->{$nombreCols} ?? null) : null,
                'email'  => $emailCol ? ($r->{$emailCol} ?? null) : null,
            ];
        })->values();

        return response()->json($out, 200);
    });


    // OAuth / Calendar / Citas
    Route::get('/google/redirect', [GoogleOauthController::class, 'redirect']);
    Route::get('/google/redirect-url', [GoogleOauthController::class, 'redirectUrl']);
    Route::get('/citas/disponibilidad/{profesional}', DisponibilidadController::class);
    Route::post('/citas', [CitaController::class, 'store']);
    Route::get('/google/calendars', [CalendariosController::class, 'index']);
    Route::post('/google/calendars', [CalendariosController::class, 'store']);

    Route::get('/citas/mis', [CitaController::class, 'index']);
    Route::get('/citas/mias', [CitaController::class, 'indexMine']);
    Route::post('/citas/{cita}/cancelar', [CitaController::class, 'cancel'])
        ->middleware('auth:sanctum');
    Route::get('/citas/mias/profesional/agrupadas', [CitaController::class, 'misCitasProfesionalAgrupadas'])
        ->middleware('auth:sanctum');
    Route::get('/citas/repositorio', [CitaController::class, 'repositorio']);


    //CITAS ASISTIDA
    Route::post('/citas/asistida', [CitaAsistidaController::class, 'store'])
        ->middleware('auth:sanctum');

    Route::post('/citas/asistida/buscar', CitaAsistidaLookupController::class)
        ->middleware('auth:sanctum');

    Route::post('/citas/asistida/disponibilidad', \App\Http\Controllers\Citas\CitaAsistidaDisponibilidadController::class)
        ->middleware('auth:sanctum');

    Route::post('/citas/asistida/validar', \App\Http\Controllers\Citas\CitaAsistidaValidationController::class)
        ->middleware('auth:sanctum');



    //RETROALIMENTACION
    // Historial con filtros por chip
    Route::get('/retroalimentacion/{perfil}/{id}', [RetroalimentacionController::class, 'showHistorial']);    //TRATAMIENTO
    // Descarga segura de archivos (Atención/Recomendación)
    Route::get('/retroalimentacion/archivo/{tipo}/{archivoId}', [RetroalimentacionController::class, 'descargarArchivo']);
    Route::get('/retroalimentacion-staff', [RepositorioStaffController::class, 'index']);
    Route::get('/retroalimentacion-staff/archivo/{tipo}/{archivoId}', [RepositorioStaffController::class, 'descargarArchivo']);




    // Listar beneficiarios disponibles
    Route::get('/tratamiento/beneficiarios', [TratamientoController::class, 'getBeneficiarios']);

    // Listar tratamientos del facilitador
    Route::get('/tratamiento', [TratamientoController::class, 'index']);

    // Registrar tratamiento
    Route::post('/tratamiento', [TratamientoController::class, 'store']);

    //Atencion
    // Beneficiarios
    Route::get('/atencion/beneficiarios', [AtencionController::class, 'getBeneficiarios']);
    // Atenciones
    Route::get('/atencion', [AtencionController::class, 'index']);
    Route::post('/atencion', [AtencionController::class, 'store']);

    //Pacientes
    Route::get('/staff/pacientes', [PacientesController::class, 'index']);
    Route::get('/staff/pacientes/{id}', [PacientesController::class, 'show']);
    Route::get('/staff/pacientes/{id}/tca', [PacientesController::class, 'ultimoTca']);


    // Archivos
    Route::post('/atencion/{id}/archivos', [AtencionController::class, 'uploadArchivo']);
    Route::get('/atencion/{id}/archivos', [AtencionController::class, 'archivos']);

    //recomedacion
    Route::get('/recomendacion/beneficiarios', [RecomendacionController::class, 'getBeneficiarios']);
    Route::get('/recomendacion', [RecomendacionController::class, 'index']);
    Route::post('/recomendacion', [RecomendacionController::class, 'store']);
    Route::post('/recomendacion/{id}/archivos', [RecomendacionController::class, 'uploadArchivo']);
    Route::get('/recomendacion/{id}/archivos', [RecomendacionController::class, 'archivos']);

    Route::get('usuarios/roles', [UsuarioController::class, 'roles']);
    Route::apiResource('usuarios', UsuarioController::class);

    Route::prefix('miembros')->group(function () {
        Route::get('apoderados', [MiembroController::class, 'apoderados']);
        Route::get('apoderados/{id}', [MiembroController::class, 'showApoderado']);

        Route::get('pacientes', [MiembroController::class, 'pacientes']);
        Route::get('pacientes/{id}', [MiembroController::class, 'showPaciente']);

        Route::get('facilitadores', [MiembroController::class, 'facilitadores']);
        Route::get('facilitadores/{id}', [MiembroController::class, 'showFacilitador']);

        Route::get('mentores', [MiembroController::class, 'mentores']);
        Route::get('mentores/{id}', [MiembroController::class, 'showMentor']);

        Route::get('operarios', [MiembroController::class, 'operarios']);
        Route::get('operarios/{id}', [MiembroController::class, 'showOperario']);
    });

    //perfil update

    Route::get('/user/me', [UserController::class, 'me']);
    Route::put('/user/update', [UserController::class, 'update']);
    Route::put('/user/password', [UserController::class, 'updatePassword']);
});


// PÚBLICA: callback de Google (no ponerla dentro del grupo)
Route::get('/google/callback', [GoogleOauthController::class, 'callback']);

//newsletter

Route::post('/newsletter', [NewsletterController::class, 'store']);
Route::get('/newsletter', [NewsletterController::class, 'index']);


//Añadido 29/08/2025
Route::get('/staff/permitidos', [CitaController::class, 'staffPermitidos'])
    ->middleware('auth:sanctum');
