<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RecomendacionArchivo extends Model
{
    use HasFactory;

    protected $table = 'recomendacion_archivo';

    protected $fillable = [
        'recomendacion_id',
        'nombre_original',
        'path',
        'mime_type',
        'size_bytes',
    ];

    protected $casts = [
        'size_bytes' => 'integer',
    ];

    // Relación inversa
    public function recomendacion()
    {
        return $this->belongsTo(Recomendacion::class, 'recomendacion_id');
    }
}
