import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Rol, Sesion, UsuarioSesion } from '../models/tratamiento.models';

const CLAVE_SESION = 'dentalvista.sesion';

function leerSesion(): Sesion | null {
  try {
    const guardada = localStorage.getItem(CLAVE_SESION);
    return guardada ? (JSON.parse(guardada) as Sesion) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly sesion = signal<Sesion | null>(leerSesion());

  readonly usuario = computed<UsuarioSesion | null>(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly autenticado = computed(() => this.sesion() !== null);

  async iniciarSesion(correo: string, password: string): Promise<UsuarioSesion> {
    return this.guardar(
      await firstValueFrom(this.http.post<Sesion>('/api/auth/login', { correo, password })),
    );
  }

  /** Acceso del paciente con el código de su expediente (p. ej. P-002) y su PIN. */
  async iniciarSesionPin(codigo: string, pin: string): Promise<UsuarioSesion> {
    return this.guardar(
      await firstValueFrom(this.http.post<Sesion>('/api/auth/login-pin', { codigo, pin })),
    );
  }

  private guardar(sesion: Sesion): UsuarioSesion {
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch {
      // Sin almacenamiento la sesión dura solo mientras la pestaña esté abierta.
    }
    this.sesion.set(sesion);
    return sesion.usuario;
  }

  cerrarSesion(): void {
    localStorage.removeItem(CLAVE_SESION);
    this.sesion.set(null);
    void this.router.navigateByUrl('/login');
  }

  /** Pantalla de inicio según el rol. */
  rutaInicio(rol: Rol | undefined = this.usuario()?.rol): string {
    if (!rol) return '/login';
    return rol === 'dentista' ? '/dentista' : '/paciente';
  }
}
