import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AccesoPaciente,
  EstadoPieza,
  Evolucion,
  Paciente,
  RegistroEvolucion,
} from '../models/tratamiento.models';
import { mensajeDeError } from '../shared/utils/errores';
import { AuthService } from './auth.service';

/** Estado del tratamiento del paciente, obtenido de la API (`backend/`). */
@Injectable({ providedIn: 'root' })
export class TratamientoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Catálogos de los selectores del formulario de evolución. */
  readonly procedimientos = [
    'Diagnóstico',
    'Limpieza y revisión',
    'Restauración',
    'Endodoncia',
    'Corona',
    'Extracción',
  ];

  readonly siguientesPasos = [
    'Revisión de pieza 36',
    'Restauración de pieza 15',
    'Limpieza de control',
    'Toma de radiografías',
    'Alta del tratamiento',
  ];

  private readonly _paciente = signal<Paciente | null>(null);
  private readonly _evoluciones = signal<Evolucion[]>([]);
  /** Usuario para el que se cargaron los datos (para no mostrar datos de otra sesión). */
  private cargadoPara: string | null = null;

  /** Borrador del profesional (no visible para el paciente). */
  readonly borrador = signal<Partial<RegistroEvolucion> | null>(null);
  /** Último error al cargar datos (se muestra como aviso en la app). */
  readonly error = signal<string | null>(null);

  readonly paciente = this._paciente.asReadonly();
  readonly recomendaciones = computed(() => this._paciente()?.recomendaciones ?? []);
  readonly antesDeAcudir = computed(() => this._paciente()?.antesDeAcudir ?? []);
  readonly pasosTotales = computed(() => this._paciente()?.pasosTotales ?? 0);
  readonly pasosCompletados = computed(() => this._paciente()?.pasosCompletados ?? 0);
  readonly porcentajeAvance = computed(() =>
    this.pasosTotales() ? Math.round((this.pasosCompletados() / this.pasosTotales()) * 100) : 0,
  );
  readonly proximaCita = computed(() => this._paciente()?.proximaCita ?? null);

  readonly evoluciones = this._evoluciones.asReadonly();

  /** Solo lo aprobado por el profesional, del más reciente al más antiguo. */
  readonly historialPaciente = computed(() =>
    this._evoluciones()
      .filter((e) => e.aprobada)
      .sort((a, b) => b.fecha.localeCompare(a.fecha)),
  );

  readonly ultimaCita = computed(() => this.historialPaciente()[0] ?? null);

  private readonly estadoPiezas = computed(
    () => new Map(this._paciente()?.piezas.map((p) => [p.numero, p.estado]) ?? []),
  );

  estadoDePieza(pieza: number): EstadoPieza {
    return this.estadoPiezas().get(pieza) ?? 'pendiente';
  }

  /**
   * Descarga expediente, historial y (para el dentista) el borrador.
   * El paciente ve su propio expediente; el dentista, por ahora, el primero que tiene asignado.
   */
  async cargar(): Promise<boolean> {
    const usuario = this.auth.usuario();
    if (!usuario) return false;

    if (this.cargadoPara !== usuario.id) {
      this._paciente.set(null);
      this._evoluciones.set([]);
      this.borrador.set(null);
      this.acceso.set(null);
      this.cargadoPara = usuario.id;
    }

    try {
      const id =
        usuario.rol === 'paciente'
          ? usuario.pacienteId
          : (await firstValueFrom(this.http.get<{ id: string }[]>('/api/pacientes')))[0]?.id;
      if (!id) throw new Error('No hay pacientes asignados a esta cuenta');

      const [paciente, evoluciones, borrador] = await Promise.all([
        firstValueFrom(this.http.get<Paciente>(`/api/pacientes/${id}`)),
        firstValueFrom(this.http.get<Evolucion[]>(`/api/pacientes/${id}/evoluciones`)),
        usuario.rol === 'dentista'
          ? firstValueFrom(
              this.http.get<Partial<RegistroEvolucion> | null>(`/api/pacientes/${id}/borrador`),
            )
          : Promise.resolve(null),
      ]);

      this._paciente.set(paciente);
      this._evoluciones.set(evoluciones);
      this.borrador.set(borrador);
      this.error.set(null);
    } catch (err) {
      this.error.set(mensajeDeError(err));
    }
    return true;
  }

  async guardarBorrador(registro: Partial<RegistroEvolucion>): Promise<void> {
    const id = this.idPaciente();
    const guardado = await firstValueFrom(
      this.http.put<Partial<RegistroEvolucion>>(`/api/pacientes/${id}/borrador`, registro),
    );
    this.borrador.set(guardado);
  }

  /**
   * Publica la evolución; el servidor actualiza odontograma, avance y próxima cita,
   * y genera un enlace de recordatorio nuevo para enviarle al paciente.
   */
  async aprobarParaPaciente(registro: RegistroEvolucion): Promise<void> {
    const id = this.idPaciente();
    const res = await firstValueFrom(
      this.http.post<{ evolucion: Evolucion; paciente: Paciente; recordatorio: { token: string } }>(
        `/api/pacientes/${id}/evoluciones`,
        registro,
      ),
    );
    this._paciente.set(res.paciente);
    this._evoluciones.update((lista) => [res.evolucion, ...lista]);
    this.borrador.set(null);
    this.acceso.update((a) => ({ tienePin: a?.tienePin ?? false, token: res.recordatorio.token }));
  }

  /** Enlace del recordatorio y estado del PIN del paciente cargado (solo dentista). */
  readonly acceso = signal<AccesoPaciente | null>(null);

  async cargarAcceso(): Promise<void> {
    const id = this.idPaciente();
    this.acceso.set(
      await firstValueFrom(this.http.get<AccesoPaciente>(`/api/pacientes/${id}/recordatorio`)),
    );
  }

  /** El dentista asigna o cambia el PIN con el que el paciente entra a la app. */
  async asignarPin(pin: string): Promise<void> {
    const id = this.idPaciente();
    await firstValueFrom(this.http.put(`/api/pacientes/${id}/pin`, { pin }));
    this.acceso.update((a) => (a ? { ...a, tienePin: true } : a));
  }

  private idPaciente(): string {
    const paciente = this._paciente();
    if (!paciente) throw new Error('No hay un paciente cargado');
    return paciente.id;
  }
}
