import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppHeader } from '../../shared/app-header/app-header';
import { EnvioRecordatorio } from '../../shared/envio-recordatorio/envio-recordatorio';
import { Icon } from '../../shared/icon/icon';
import { TratamientoService } from '../../services/tratamiento.service';
import {
  ETIQUETA_ESTADO,
  EstadoPieza,
  PIEZAS_VALIDAS,
  RegistroEvolucion,
} from '../../models/tratamiento.models';
import { mensajeDeError } from '../../shared/utils/errores';

/** Tamaño máximo de la foto (debe coincidir con el límite del backend). */
const MAX_FOTO_BYTES = 2 * 1024 * 1024;

function piezaFdi(control: AbstractControl<number | null>): ValidationErrors | null {
  const v = control.value;
  return v === null || PIEZAS_VALIDAS.has(Number(v)) ? null : { piezaFdi: true };
}

/** Fecha local de hoy en formato `AAAA-MM-DD` (para `<input type="date">`). */
function hoyIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type Mensaje ={ tipo: 'ok' | 'borrador' | 'error'; texto: string };

/** Figura 3 · Registro de evolución de una cita con aprobación profesional y fotografía autorizada. */
@Component({
  selector: 'app-registrar-evolucion',
  imports: [AppHeader, EnvioRecordatorio, Icon, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registrar-evolucion.html',
  styleUrl: './registrar-evolucion.css',
})
export class RegistrarEvolucion implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly tratamiento = inject(TratamientoService);

  /** Query param `?pieza=NN` (se enlaza con `withComponentInputBinding`). */
  readonly pieza = input<string>();

  protected readonly estados = Object.entries(ETIQUETA_ESTADO) as [EstadoPieza, string][];
  protected readonly foto = signal<string | null>(null);
  protected readonly mensaje = signal<Mensaje | null>(null);
  protected readonly enviando = signal(false);

  /** El formulario empieza vacío (solo la fecha de la cita toma el día de hoy). */
  protected readonly form = this.fb.group({
    pieza: this.fb.control<number | null>(null, [Validators.required, piezaFdi]),
    procedimiento: ['', Validators.required],
    estado: this.fb.control<EstadoPieza | ''>('', Validators.required),
    fecha: [hoyIso(), Validators.required],
    siguientePaso: ['', Validators.required],
    siguienteFecha: ['', Validators.required],
    siguienteHora: ['', Validators.required],
    notaPaciente: ['', Validators.maxLength(300)],
    consentimientoFoto: [false],
  });

  ngOnInit(): void {
    const borrador = this.tratamiento.borrador();
    if (borrador) {
      const { foto, ...valores } = borrador;
      this.form.patchValue(valores);
      this.foto.set(foto ?? null);
    }
    const pieza = Number(this.pieza());
    if (pieza) {
      this.form.controls.pieza.setValue(pieza);
      this.form.controls.estado.setValue(
        this.tratamiento.estadoDePieza(pieza) === 'pendiente' ? 'en-proceso' : 'atendido',
      );
    }
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected seleccionarFoto(event: Event): void {
    const entrada = event.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) {
      this.mensaje.set({ tipo: 'error', texto: 'Usa una imagen PNG, JPG o WEBP.' });
      return;
    }
    if (archivo.size > MAX_FOTO_BYTES) {
      this.mensaje.set({ tipo: 'error', texto: 'La fotografía debe pesar 2 MB o menos.' });
      return;
    }
    const lector = new FileReader();
    lector.onload = () => this.foto.set(lector.result as string);
    lector.readAsDataURL(archivo);
  }

  protected quitarFoto(): void {
    this.foto.set(null);
  }

  protected async guardarBorrador(): Promise<void> {
    await this.ejecutar(async () => {
      const v = this.form.getRawValue();
      // Un borrador puede estar incompleto: solo se envían los campos que ya tienen valor.
      const llenos = Object.fromEntries(
        Object.entries(v).filter(([, valor]) => valor !== '' && valor !== null),
      ) as Partial<RegistroEvolucion>;
      await this.tratamiento.guardarBorrador({
        ...llenos,
        pieza: v.pieza === null ? undefined : Number(v.pieza),
        foto: this.foto(),
      });
      return { tipo: 'borrador', texto: 'Borrador guardado. Todavía no es visible para el paciente.' };
    });
  }

  protected async aprobar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.mensaje.set({ tipo: 'error', texto: 'Revisa los campos marcados en rojo.' });
      return;
    }
    await this.ejecutar(async () => {
      await this.tratamiento.aprobarParaPaciente(this.registro());
      return {
        tipo: 'ok',
        texto: 'Evolución aprobada y publicada en la vista del paciente. Envíale el recordatorio abajo.',
      };
    });
  }

  private async ejecutar(accion: () => Promise<Mensaje>): Promise<void> {
    this.enviando.set(true);
    this.mensaje.set(null);
    try {
      this.mensaje.set(await accion());
    } catch (err) {
      this.mensaje.set({ tipo: 'error', texto: mensajeDeError(err) });
    } finally {
      this.enviando.set(false);
    }
  }

  private registro(): RegistroEvolucion {
    const v = this.form.getRawValue();
    // `aprobar()` ya comprobó que el formulario es válido, así que `estado` no está vacío.
    return { ...v, pieza: Number(v.pieza), estado: v.estado as EstadoPieza, foto: this.foto() };
  }
}
