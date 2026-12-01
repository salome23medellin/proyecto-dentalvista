/** Estado clínico de una pieza dental dentro del plan de tratamiento. */
export type EstadoPieza = 'atendido' | 'en-proceso' | 'pendiente';

export const ETIQUETA_ESTADO: Record<EstadoPieza, string> = {
  atendido: 'Atendido',
  'en-proceso': 'En proceso',
  pendiente: 'Pendiente',
};

export type Rol = 'dentista' | 'paciente';

/** Usuario de la sesión (lo devuelve `POST /api/auth/login`). */
export interface UsuarioSesion {
  id: string;
  nombre: string;
  rol: Rol;
  pacienteId: string | null;
}

export interface Sesion {
  token: string;
  usuario: UsuarioSesion;
}

/** Expediente del paciente (`GET /api/pacientes/:id`). */
export interface Paciente {
  id: string;
  /** Código visible, p. ej. `P-001`. */
  codigo: string;
  nombre: string;
  tratamiento: string;
  pasosTotales: number;
  pasosCompletados: number;
  /** Solo trae las piezas que no están pendientes. */
  piezas: { numero: number; estado: EstadoPieza }[];
  proximaCita: ProximaCita | null;
  recomendaciones: string[];
  antesDeAcudir: string[];
}

/** Registro de evolución de una cita (Figura 3). */
export interface Evolucion {
  id: string;
  /** Número de pieza (notación FDI). `null` cuando el registro no es de una pieza (p. ej. diagnóstico). */
  pieza: number | null;
  procedimiento: string;
  /** Texto corto que ve el paciente en su historial. */
  resumen: string;
  estado: EstadoPieza;
  /** Fecha ISO `YYYY-MM-DD`. */
  fecha: string;
  siguientePaso: string;
  notaPaciente: string;
  /** Imagen en data URL (solo prototipo). */
  foto: string | null;
  consentimientoFoto: boolean;
  /** `true` cuando el profesional aprobó publicarla en la vista del paciente. */
  aprobada: boolean;
}

export interface ProximaCita {
  descripcion: string;
  pieza: number | null;
  /** Fecha ISO `YYYY-MM-DD`. */
  fecha: string;
  /** Hora `HH:mm`. */
  hora: string;
}

/**
 * Recordatorio público (`GET /api/recordatorios/:token`), Figura 4.
 * Solo fecha y hora de la cita: sin nombre, tratamiento, piezas, diagnósticos ni fotografías.
 * El detalle se consulta después de autenticarse con código + PIN.
 */
export interface RecordatorioPublico {
  /** Código del expediente: solo se usa para prellenar el inicio de sesión, no se muestra. */
  codigo: string;
  proximaCita: { fecha: string; hora: string } | null;
}

/** Datos del recordatorio dentro de la app (con sesión iniciada). */
export interface RecordatorioCompleto {
  codigo: string;
  tratamiento: string;
  proximaCita: ProximaCita | null;
  antesDeAcudir: string[];
}

/** Estado del enlace de recordatorio y del PIN de un paciente (vista del dentista). */
export interface AccesoPaciente {
  token: string;
  tienePin: boolean;
}

/** Datos que captura el formulario de registro de evolución. */
export interface RegistroEvolucion {
  pieza: number;
  procedimiento: string;
  estado: EstadoPieza;
  fecha: string;
  siguientePaso: string;
  siguienteFecha: string;
  siguienteHora: string;
  notaPaciente: string;
  foto: string | null;
  consentimientoFoto: boolean;
}

/** Piezas permanentes en notación FDI, en el orden en que se dibujan en el odontograma. */
export const ARCADA_SUPERIOR = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const ARCADA_INFERIOR = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const PIEZAS_VALIDAS = new Set([...ARCADA_SUPERIOR, ...ARCADA_INFERIOR]);
