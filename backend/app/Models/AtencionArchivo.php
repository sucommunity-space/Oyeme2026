<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AtencionArchivo extends Model
{
    use HasFactory;

    protected $table = 'atencion_archivo';

    protected $fillable = [
        'atencion_id',
        'nombre_original',
        'path',
        'mime_type',
        'size_bytes',
    ];

    /* Relaciones */
    public function atencion()
    {
        return $this->belongsTo(Atencion::class);
    }
}
