import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { TratamientoService } from '../../services/tratamiento.service';

/** Encabezado azul común a las cuatro pantallas del prototipo. */
@Component({
  selector: 'app-header',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-header.html',
  styleUrl: './app-header.css',
})
export class AppHeader {
  readonly titulo = input.required<string>();
  /** Texto del bloque derecho. Por defecto muestra el tratamiento del paciente. */
  readonly detalle = input<string | null>(null);
  /** Código del paciente. Por defecto, el del paciente cargado en la sesión. */
  readonly codigo = input<string | null>(null);

  protected readonly paciente = inject(TratamientoService).paciente;
}
