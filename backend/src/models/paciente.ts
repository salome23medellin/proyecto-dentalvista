import { InferSchemaType, Schema, model } from 'mongoose';
import { ESTADOS } from '../utils/dental';
import { opcionesEsquema } from './opciones';

const piezaSchema = new Schema(
  {
    numero: { type: Number, required: true },
    estado: { type: String, enum: ESTADOS, required: true },
  },
  { _id: false },
);

const citaSchema = new Schema(
  {
    descripcion: { type: String, required: true },
    pieza: { type: Number, default: null },
    fecha: { type: String, required: true }, // AAAA-MM-DD
    hora: { type: String, required: true }, // HH:mm
  },
  { _id: false },
);

const pacienteSchema = new Schema(
  {
    codigo: { type: String, required: true, unique: true, trim: true }, // p. ej. P-001
    nombre: { type: String, required: true, trim: true },
    tratamiento: { type: String, required: true },
    dentista: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    pasosTotales: { type: Number, required: true, min: 1 },
    pasosCompletados: { type: Number, default: 0, min: 0 },
    /** Solo se guardan las piezas con estado distinto de `pendiente`. */
    piezas: { type: [piezaSchema], default: [] },
    proximaCita: { type: citaSchema, default: null },
    recomendaciones: { type: [String], default: [] },
    antesDeAcudir: { type: [String], default: [] },
    /** Borrador del profesional. Oculto por defecto para que nunca llegue al paciente. */
    borrador: { type: Schema.Types.Mixed, default: null, select: false },
    /** PIN de acceso del paciente (hash bcrypt). Lo asigna el dentista. */
    pinHash: { type: String, default: null, select: false },
    /**
     * Token aleatorio del enlace público del recordatorio (`/r/<token>`).
     * Se renueva cada vez que el dentista aprueba una evolución.
     */
    recordatorioToken: { type: String, select: false },
  },
  opcionesEsquema,
);

pacienteSchema.index(
  { recordatorioToken: 1 },
  { unique: true, partialFilterExpression: { recordatorioToken: { $type: 'string' } } },
);

export type PacienteDoc = InferSchemaType<typeof pacienteSchema>;
export const Paciente = model('Paciente', pacienteSchema);
