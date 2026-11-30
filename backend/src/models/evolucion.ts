import { InferSchemaType, Schema, model } from 'mongoose';
import { ESTADOS } from '../utils/dental';
import { opcionesEsquema } from './opciones';

/** Evolución de una cita aprobada por el profesional (lo que ve el paciente en su historial). */
const evolucionSchema = new Schema(
  {
    paciente: { type: Schema.Types.ObjectId, ref: 'Paciente', required: true, index: true },
    registradaPor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    /** `null` cuando el registro no corresponde a una pieza (p. ej. diagnóstico). */
    pieza: { type: Number, default: null },
    procedimiento: { type: String, required: true },
    resumen: { type: String, required: true },
    estado: { type: String, enum: ESTADOS, required: true },
    fecha: { type: String, required: true }, // AAAA-MM-DD
    siguientePaso: { type: String, default: '' },
    notaPaciente: { type: String, default: '' },
    /** Imagen en data URL. Solo se guarda si hubo consentimiento. */
    foto: { type: String, default: null },
    consentimientoFoto: { type: Boolean, default: false },
    aprobada: { type: Boolean, default: true },
    aprobadaEn: { type: Date, default: () => new Date() },
  },
  opcionesEsquema,
);

export type EvolucionDoc = InferSchemaType<typeof evolucionSchema>;
export const Evolucion = model('Evolucion', evolucionSchema, 'evoluciones');
