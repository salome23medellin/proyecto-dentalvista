import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TratamientoService } from '../../services/tratamiento.service';
import { Icon } from '../icon/icon';
import { mensajeDeError } from '../utils/errores';
import { fechaLarga } from '../utils/fechas';

/**
 * Panel del dentista: asigna el PIN del paciente y le envía el recordatorio (Figura 4).
 * El mensaje solo lleva la fecha y el enlace; nunca diagnósticos ni el PIN.
 */
@Component({
  selector: 'app-envio-recordatorio',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './envio-recordatorio.html',
  styleUrl: './envio-recordatorio.css',
})
export class EnvioRecordatorio {
  protected readonly tratamiento = inject(TratamientoService);

  protected readonly error = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly guardandoPin = signal(false);

  protected readonly formPin = inject(NonNullableFormBuilder).group({
    pin: ['', [Validators.required, Validators.pattern(/^\d{4,6}$/)]],
  });

  /** Enlace público del recordatorio, p. ej. `http://localhost:4200/r/abc…`. */
  protected readonly enlace = computed(() => {
    const token = this.tratamiento.acceso()?.token;
    return token ? `${window.location.origin}/r/${token}` : null;
  });

  /** Texto discreto, apto para verse en la pantalla bloqueada del teléfono. */
  protected readonly mensaje = computed(() => {
    const enlace = this.enlace();
    if (!enlace) return '';
    const cita = this.tratamiento.proximaCita();
    const cuando = cita ? `${fechaLarga(cita.fecha)} a las ${cita.hora}` : 'próximamente';
    return (
      `DentalVista: tienes una próxima cita dental el ${cuando}. ` +
      `Consulta los detalles aquí: ${enlace}`
    );
  });

  protected readonly enlaceWhatsApp = computed(
    () => `https://wa.me/?text=${encodeURIComponent(this.mensaje())}`,
  );

  constructor() {
    if (!this.tratamiento.acceso() && this.tratamiento.paciente()) {
      this.tratamiento.cargarAcceso().catch((err) => this.error.set(mensajeDeError(err)));
    }
  }

  protected async asignarPin(): Promise<void> {
    if (this.formPin.invalid) {
      this.formPin.markAllAsTouched();
      return;
    }
    this.guardandoPin.set(true);
    this.error.set(null);
    this.aviso.set(null);
    try {
      await this.tratamiento.asignarPin(this.formPin.getRawValue().pin);
      this.formPin.reset();
      this.aviso.set('PIN guardado. Entrégaselo al paciente en el consultorio (no se envía por mensaje).');
    } catch (err) {
      this.error.set(mensajeDeError(err));
    } finally {
      this.guardandoPin.set(false);
    }
  }

  protected async copiar(): Promise<void> {
    this.error.set(null);
    try {
      await navigator.clipboard.writeText(this.mensaje());
      this.aviso.set('Mensaje copiado. Pégalo en WhatsApp, SMS o correo.');
    } catch {
      this.error.set('No se pudo copiar automáticamente. Selecciona el enlace y cópialo.');
    }
  }
}
