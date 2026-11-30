import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './services/auth.service';
import { cargarTratamiento, requiereRol, requiereSesion, soloInvitado } from './services/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'DentalVista · Iniciar sesión',
    canActivate: [soloInvitado],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    // Enlace que recibe el paciente: se abre SIN sesión y solo muestra datos no sensibles.
    path: 'r/:token',
    title: 'DentalVista · Recordatorio de cita',
    loadComponent: () => import('./pages/recordatorio/recordatorio').then((m) => m.Recordatorio),
  },
  {
    // Todas estas pantallas requieren sesión y cargan los datos del paciente desde la API.
    path: '',
    canActivate: [requiereSesion],
    resolve: { tratamiento: cargarTratamiento },
    runGuardsAndResolvers: 'always',
    children: [
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).rutaInicio() },
      {
        path: 'dentista',
        title: 'DentalVista · Vista del dentista',
        canActivate: [requiereRol('dentista')],
        loadComponent: () =>
          import('./pages/vista-dentista/vista-dentista').then((m) => m.VistaDentista),
      },
      {
        path: 'registrar-evolucion',
        title: 'DentalVista · Registrar evolución',
        canActivate: [requiereRol('dentista')],
        loadComponent: () =>
          import('./pages/registrar-evolucion/registrar-evolucion').then(
            (m) => m.RegistrarEvolucion,
          ),
      },
      {
        // El dentista también puede abrirla para previsualizar lo que ve el paciente.
        path: 'paciente',
        title: 'DentalVista · Mi tratamiento',
        loadComponent: () =>
          import('./pages/vista-paciente/vista-paciente').then((m) => m.VistaPaciente),
      },
      {
        path: 'recordatorio',
        title: 'DentalVista · Recordatorio',
        loadComponent: () => import('./pages/recordatorio/recordatorio').then((m) => m.Recordatorio),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
