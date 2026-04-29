<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AsignacionStaff extends Model
{
    use HasFactory;

    protected $table = 'asignacion_staff';
    public $timestamps = true;

    protected $fillable = [
        'apoderado_id',
        'categoria',            
        'facilitadora_usuario_id',  
    ];

    /**
     * Relación: un staff pertenece a un apoderado.
     */
    public function apoderado()
    {
        return $this->belongsTo(Apoderado::class, 'apoderado_id');
    }

    /**
     * Relación: el usuario que es facilitadora o mentora.
     */
    public function facilitadoraUsuario()
    {
        return $this->belongsTo(User::class, 'facilitadora_usuario_id');
    }
}
