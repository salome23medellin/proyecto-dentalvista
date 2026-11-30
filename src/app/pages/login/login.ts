import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UsuarioSesion } from '../../models/tratamiento.models';
import { AuthService } from '../../services/auth.service';
import { Icon } from '../../shared/icon/icon';
import { mensajeDeError } from '../../shared/utils/errores';

type Modo = 'paciente' | 'dentista';

/**
 * Inicio de sesión.
 * - Paciente: código de expediente + PIN que le asignó su dentista (llega aquí desde el recordatorio).
 * - Dentista: correo y contraseña.
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  /** `?codigo=P-002` viene del botón "Ver mi progreso" del recordatorio. */
  private readonly codigoInicial = inject(ActivatedRoute).snapshot.queryParamMap.get('codigo') ?? '';

  protected readonly modo = signal<Modo>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('modo') === 'dentista' ? 'dentista' : 'paciente',
  );
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly formPaciente = this.fb.group({
    codigo: [this.codigoInicial, [Validators.required, Validators.maxLength(20)]],
    pin: ['', [Validators.required, Validators.pattern(/^\d{4,6}$/)]],
  });

  protected readonly formDentista = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected cambiarModo(modo: Modo): void {
    this.modo.set(modo);
    this.error.set(null);
  }

  protected async entrarPaciente(): Promise<void> {
    if (this.formPaciente.invalid) {
      this.formPaciente.markAllAsTouched();
      return;
    }
    const { codigo, pin } = this.formPaciente.getRawValue();
    await this.entrar(() => this.auth.iniciarSesionPin(codigo.trim().toUpperCase(), pin));
  }

  protected async entrarDentista(): Promise<void> {
    if (this.formDentista.invalid) {
      this.formDentista.markAllAsTouched();
      return;
    }
    const { correo, password } = this.formDentista.getRawValue();
    await this.entrar(() => this.auth.iniciarSesion(correo, password));
  }

  private async entrar(accion: () => Promise<UsuarioSesion>): Promise<void> {
    this.enviando.set(true);
    this.error.set(null);
    try {
      const usuario = await accion();
      await this.router.navigateByUrl(this.auth.rutaInicio(usuario.rol));
    } catch (err) {
      this.error.set(mensajeDeError(err));
    } finally {
      this.enviando.set(false);
    }
  }
}
