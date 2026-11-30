import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppHeader } from '../../shared/app-header/app-header';
import { Icon } from '../../shared/icon/icon';
import { TratamientoService } from '../../services/tratamiento.service';
import { fechaCorta, fechaNumerica } from '../../shared/utils/fechas';

/** Figura 2 · Vista del paciente «Mi tratamiento» con historial visual, avance y siguiente cita. */
@Component({
  selector: 'app-vista-paciente',
  imports: [AppHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vista-paciente.html',
  styleUrl: './vista-paciente.css',
})
export class VistaPaciente {
  protected readonly tratamiento = inject(TratamientoService);
  protected readonly fechaCorta = fechaCorta;
  protected readonly fechaNumerica = fechaNumerica;
}
