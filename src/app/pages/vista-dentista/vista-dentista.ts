import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppHeader } from '../../shared/app-header/app-header';
import { EnvioRecordatorio } from '../../shared/envio-recordatorio/envio-recordatorio';
import { Icon, NombreIcono } from '../../shared/icon/icon';
import { TratamientoService } from '../../services/tratamiento.service';
import {
  ARCADA_INFERIOR,
  ARCADA_SUPERIOR,
  ETIQUETA_ESTADO,
  EstadoPieza,
} from '../../models/tratamiento.models';
import { fechaNumerica } from '../../shared/utils/fechas';

/** Figura 1 · Vista profesional del dentista con odontograma de seguimiento y próximo paso. */
@Component({
  selector: 'app-vista-dentista',
  imports: [AppHeader, EnvioRecordatorio, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vista-dentista.html',
  styleUrl: './vista-dentista.css',
})
export class VistaDentista {
  protected readonly tratamiento = inject(TratamientoService);

  /** Cada arcada se divide en cuadrante derecho e izquierdo del paciente. */
  protected readonly arcadas = [
    { nombre: 'Arcada superior', cuadrantes: [ARCADA_SUPERIOR.slice(0, 8), ARCADA_SUPERIOR.slice(8)] },
    { nombre: 'Arcada inferior', cuadrantes: [ARCADA_INFERIOR.slice(0, 8), ARCADA_INFERIOR.slice(8)] },
  ];

  protected readonly resumen: { icono: NombreIcono; texto: string }[] = [
    { icono: 'clipboard', texto: 'procedimientos de la cita' },
    { icono: 'tooth', texto: 'dientes tratados' },
    { icono: 'camera', texto: 'fotografía autorizada' },
    { icono: 'list', texto: 'indicaciones' },
    { icono: 'arrow-circle', texto: 'siguiente paso' },
  ];

  protected readonly fechaNumerica = fechaNumerica;

  protected estado(pieza: number): EstadoPieza {
    return this.tratamiento.estadoDePieza(pieza);
  }

  protected etiqueta(pieza: number): string {
    return `Pieza ${pieza}: ${ETIQUETA_ESTADO[this.estado(pieza)].toLowerCase()}. Registrar evolución`;
  }
}
