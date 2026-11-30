import { inject } from '@angular/core';
import { CanActivateFn, ResolveFn, Router } from '@angular/router';
import { Rol } from '../models/tratamiento.models';
import { AuthService } from './auth.service';
import { TratamientoService } from './tratamiento.service';

/** Solo deja pasar si hay sesión iniciada. */
export const requiereSesion: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() || inject(Router).createUrlTree(['/login']);
};

/** Solo deja pasar al rol indicado; a los demás los manda a su pantalla de inicio. */
export function requiereRol(rol: Rol): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const usuario = auth.usuario();
    if (!usuario) return router.createUrlTree(['/login']);
    return usuario.rol === rol || router.createUrlTree([auth.rutaInicio(usuario.rol)]);
  };
}

/** Evita mostrar el login a quien ya inició sesión. */
export const soloInvitado: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.autenticado() || inject(Router).createUrlTree([auth.rutaInicio()]);
};

/** Carga desde la API el tratamiento del paciente antes de mostrar la pantalla. */
export const cargarTratamiento: ResolveFn<boolean> = () => inject(TratamientoService).cargar();
