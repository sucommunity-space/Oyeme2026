<?php

namespace App\Http\Requests\Citas;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use Carbon\Carbon;

class StoreCitaRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Autorización fina se hace en el Controller
        return true;
    }

    /**
     * Normaliza campos antes de validar.
     * - Deduce actor_tipo desde el header Perfil-Activo si no viene.
     * - Acepta alias del front (staff_id, hora, slotMinutos, correoContacto, invitadosExtra).
     * - Completa paciente_id desde el header si actor_tipo=paciente.
     */
    protected function prepareForValidation(): void
    {
        // 1) Deducir actor desde el header si no vino explícito
        $actor = $this->input('actor_tipo');
        if (!$actor) {
            $perfil = (string) $this->header('Perfil-Activo', '');
            if ($perfil === 'apoderado') {
                $actor = 'apoderado';
            } elseif (str_starts_with($perfil, 'paciente:')) {
                $actor = 'paciente';
                $id = (int) substr($perfil, strlen('paciente:'));
                if ($id > 0 && !$this->filled('paciente_id')) {
                    $this->merge(['paciente_id' => $id]);
                }
            } elseif (ctype_digit($perfil)) {
                // compat: “123”
                $actor = 'paciente';
                if (!$this->filled('paciente_id')) {
                    $this->merge(['paciente_id' => (int) $perfil]);
                }
            }
            if ($actor) {
                $this->merge(['actor_tipo' => $actor]);
            }
        }

        // 2) Alias del front
        if (!$this->filled('profesional_id') && $this->filled('staff_id')) {
            $this->merge(['profesional_id' => (int) $this->input('staff_id')]);
        }
        if (!$this->filled('hora_inicio') && $this->filled('hora')) {
            $this->merge(['hora_inicio' => (string) $this->input('hora')]);
        }
        if (!$this->filled('slot_minutos') && $this->filled('slotMinutos')) {
            $this->merge(['slot_minutos' => (int) $this->input('slotMinutos')]);
        }
        if (!$this->filled('correo_contacto') && $this->filled('correoContacto')) {
            $this->merge(['correo_contacto' => (string) $this->input('correoContacto')]);
        }
        if (!$this->filled('invitados_extra') && $this->filled('invitadosExtra')) {
            $this->merge(['invitados_extra' => $this->input('invitadosExtra')]);
        }

        // 3) Defaults
        $this->merge([
            'tz'           => $this->input('tz') ?: 'America/Lima',
            'slot_minutos' => $this->input('slot_minutos') ?: 30,
        ]);
    }

    public function rules(): array
    {
        return [
            // Quién agenda
            'actor_tipo'     => ['nullable', Rule::in(['apoderado','paciente'])],

            // Participantes
            'profesional_id' => ['required','integer','exists:users,id'],
            // paciente_id solo cuando actor es paciente
            'paciente_id'    => ['nullable','integer','exists:paciente,id','required_if:actor_tipo,paciente'],

            // Fechas/horas: usa start/end (ISO) o fecha+hora_inicio
            'start'          => ['nullable','date'],
            'end'            => ['nullable','date','after:start'],
            'fecha'          => ['required_without:start','date_format:Y-m-d'],
            'hora_inicio'    => ['required_without:start','date_format:H:i'],
            'slot_minutos'   => ['nullable','integer','in:15,20,30,45,60'],

            'tz'             => ['nullable','string','max:64'],
            'motivo'         => ['nullable','string','max:500'],
            'correo_contacto'=> ['nullable','email','max:190'],

            // Invitados extra: aceptamos array de emails; si llega string "a@b, c@d" se procesará en el Controller
            'invitados_extra'    => ['nullable'],
            'invitados_extra.*'  => ['email','max:190'],
        ];
    }

    public function messages(): array
    {
        return [
            'profesional_id.required'   => 'Selecciona un profesional.',
            'profesional_id.exists'     => 'El profesional no existe.',

            'paciente_id.required_if'   => 'Selecciona un paciente.',
            'paciente_id.exists'        => 'El paciente no existe.',

            'fecha.required_without'    => 'Indica la fecha (o envía start/end).',
            'hora_inicio.required_without' => 'Indica la hora de inicio (o envía start/end).',

            'end.after'                 => 'La hora de fin debe ser posterior al inicio.',
            'slot_minutos.in'           => 'La duración debe ser 15, 20, 30, 45 o 60 minutos.',
            'correo_contacto.email'     => 'El correo de contacto no es válido.',
            'invitados_extra.*.email'   => 'Uno de los correos adicionales no es válido.',
        ];
    }

    /**
     * Regla de negocio: mínimo 24 horas de anticipación.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $tz = (string) $this->input('tz', 'America/Lima');

            try {
                if ($this->filled('start')) {
                    $inicio = Carbon::parse((string) $this->input('start'))->setTimezone($tz);
                } else {
                    $fecha = (string) $this->input('fecha');
                    $hora  = (string) $this->input('hora_inicio');
                    $inicio = Carbon::createFromFormat('Y-m-d H:i', "{$fecha} {$hora}", $tz);
                }
            } catch (\Throwable $e) {
                $v->errors()->add('hora_inicio', 'Fecha u hora inválida.');
                return;
            }

            // ≥ 24h
            $min = Carbon::now($tz)->addDay();
            if ($inicio->lt($min)) {
                $v->errors()->add('hora_inicio', 'La cita debe programarse con al menos 24 horas de anticipación.');
            }
        });
    }
}
