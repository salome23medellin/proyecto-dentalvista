import { z } from 'zod';
import { ESTADOS, MAX_FOTO_CARACTERES, PIEZAS_VALIDAS } from './dental';

// Mensajes de validación en español.
z.config(z.locales.es());

const fechaIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD')
  .refine((f) => !Number.isNaN(Date.parse(f)), 'Fecha inválida');

export const loginSchema = z.object({
  correo: z.string().trim().toLowerCase().min(3).max(120),
  password: z.string().min(1).max(200),
});

const pin = z.string().regex(/^\d{4,6}$/, 'El PIN debe tener de 4 a 6 dígitos');

/** Acceso del paciente con su código de expediente y PIN. */
export const loginPinSchema = z.object({
  codigo: z.string().trim().toUpperCase().min(1).max(20),
  pin,
});

/** El dentista asigna o cambia el PIN de un paciente. */
export const asignarPinSchema = z.object({ pin });

/** Registro de evolución de una cita (Figura 3). */
export const registroSchema = z.object({
  pieza: z
    .number()
    .int()
    .refine((n) => PIEZAS_VALIDAS.has(n), 'Pieza inválida: usa notación FDI (11–48)'),
  procedimiento: z.string().trim().min(1).max(80),
  estado: z.enum(ESTADOS),
  fecha: fechaIso,
  siguientePaso: z.string().trim().min(1).max(120),
  siguienteFecha: fechaIso,
  siguienteHora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usa el formato HH:mm'),
  notaPaciente: z.string().trim().max(300).default(''),
  foto: z
    .string()
    .max(MAX_FOTO_CARACTERES, 'La fotografía es demasiado grande (máx. 2 MB)')
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Formato de imagen no válido')
    .nullable()
    .default(null),
  consentimientoFoto: z.boolean(),
});

/** Un borrador puede estar incompleto, pero lo que trae debe tener el tipo correcto. */
export const borradorSchema = registroSchema.partial().extend({
  pieza: z.number().int().nullable().optional(),
});

export type Registro = z.infer<typeof registroSchema>;
