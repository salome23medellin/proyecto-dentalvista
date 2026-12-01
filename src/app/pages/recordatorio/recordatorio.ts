import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { RecordatorioCompleto, RecordatorioPublico } from '../../models/tratamiento.models';
import { TratamientoService } from '../../services/tratamiento.service';
import { AppHeader } from '../../shared/app-header/app-header';
import { Icon } from '../../shared/icon/icon';
import { mensajeDeError } from '../../shared/utils/errores';
import { fechaLarga } from '../../shared/utils/fechas';

/**
 * Figura 4 · Recordatorio de continuidad entre citas.
 *
 * Dos formas de abrirla:
 * - `/r/:token` → enlace que recibe el paciente. NO requiere sesión y SOLO muestra la fecha y la
 *   hora de la cita; "Ver mi progreso" pide código + PIN. Ningún dato clínico.
 * - `/recordatorio` → dentro de la app, con la sesión ya iniciada: siguiente paso e indicaciones.
 */
@Component({
  selector: 'app-recordatorio',
  imports: [AppHeader, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recordatorio.html',
  styleUrl: './recordatorio.css',
})
export class Recordatorio {
  private readonly tratamiento = inject(TratamientoService);
  private readonly http = inject(HttpClient);

  /** Token del enlace público; `null` cuando se abre dentro de la app. */
  protected readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token');

  /** Datos del enlace público: solo código (no se muestra), fecha y hora. */
  private readonly publico = signal<RecordatorioPublico | null>(null);
  protected readonly cargando = signal(this.token !== null);
  protected readonly error = signal<string | null>(null);

  /** Datos completos, solo dentro de la app con sesión iniciada. */
  protected readonly completo = computed<RecordatorioCompleto | null>(() => {
    if (this.token) return null;
    const p = this.tratamiento.paciente();
    return p
      ? { codigo: p.codigo, tratamiento: p.tratamiento, proximaCita: p.proximaCita, antesDeAcudir: p.antesDeAcudir }
      : null;
  });

  protected readonly fechaCita = computed(() => {
    const c = this.token ? this.publico()?.proximaCita : this.completo()?.proximaCita;
    return c ? `${fechaLarga(c.fecha)} · ${c.hora}` : 'Sin cita programada';
  });

  /** Desde el enlace público, "Ver mi progreso" lleva a autenticarse con código + PIN. */
  protected readonly destinoProgreso = computed(() =>
    this.token
      ? { ruta: '/login', query: { codigo: this.publico()?.codigo ?? '' } }
      : { ruta: '/paciente', query: {} },
  );

  constructor() {
    if (this.token) void this.cargarPublico(this.token);
  }

  private async cargarPublico(token: string): Promise<void> {
    try {
      this.publico.set(
        await firstValueFrom(this.http.get<RecordatorioPublico>(`/api/recordatorios/${encodeURIComponent(token)}`)),
      );
    } catch (err) {
      this.error.set(mensajeDeError(err));
    } finally {
      this.cargando.set(false);
    }
  }
}
