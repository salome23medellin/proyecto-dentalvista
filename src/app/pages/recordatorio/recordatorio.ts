import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { RecordatorioPublico } from '../../models/tratamiento.models';
import { TratamientoService } from '../../services/tratamiento.service';
import { AppHeader } from '../../shared/app-header/app-header';
import { Icon } from '../../shared/icon/icon';
import { mensajeDeError } from '../../shared/utils/errores';
import { fechaLarga } from '../../shared/utils/fechas';

/**
 * Figura 4 · Recordatorio de continuidad entre citas.
 *
 * Dos formas de abrirla:
 * - `/r/:token` → enlace que recibe el paciente. NO requiere sesión y solo muestra fecha,
 *   siguiente paso e indicaciones; "Ver mi progreso" pide código + PIN.
 * - `/recordatorio` → dentro de la app, con la sesión ya iniciada.
 * No muestra diagnósticos ni fotografías: el detalle se consulta después de autenticarse.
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

  private readonly publico = signal<RecordatorioPublico | null>(null);
  protected readonly cargando = signal(this.token !== null);
  protected readonly error = signal<string | null>(null);

  /** Datos a mostrar, vengan del enlace público o del paciente con sesión. */
  protected readonly datos = computed<RecordatorioPublico | null>(() => {
    if (this.token) return this.publico();
    const p = this.tratamiento.paciente();
    return p
      ? { codigo: p.codigo, tratamiento: p.tratamiento, proximaCita: p.proximaCita, antesDeAcudir: p.antesDeAcudir }
      : null;
  });

  protected readonly fechaCita = computed(() => {
    const c = this.datos()?.proximaCita;
    return c ? `${fechaLarga(c.fecha)} · ${c.hora}` : 'Sin cita programada';
  });

  /** Desde el enlace público, "Ver mi progreso" lleva a autenticarse con código + PIN. */
  protected readonly destinoProgreso = computed(() =>
    this.token ? { ruta: '/login', query: { codigo: this.datos()?.codigo ?? '' } } : { ruta: '/paciente', query: {} },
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
