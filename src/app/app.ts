import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Rol } from './models/tratamiento.models';
import { AuthService } from './services/auth.service';
import { TratamientoService } from './services/tratamiento.service';

/** Versión publicada del PMV. Debe coincidir con `version` en package.json y con el README. */
export const VERSION_APP = '1.0.0';

const PANTALLAS: { ruta: string; texto: string; roles: Rol[] }[] = [
  { ruta: '/dentista', texto: 'Odontograma', roles: ['dentista'] },
  { ruta: '/registrar-evolucion', texto: 'Registrar evolución', roles: ['dentista'] },
  { ruta: '/paciente', texto: 'Mi tratamiento', roles: ['dentista', 'paciente'] },
  { ruta: '/recordatorio', texto: 'Recordatorio', roles: ['dentista', 'paciente'] },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly errorDatos = inject(TratamientoService).error;
  protected readonly version = VERSION_APP;

  protected readonly pantallas = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return rol ? PANTALLAS.filter((p) => p.roles.includes(rol)) : [];
  });
}
