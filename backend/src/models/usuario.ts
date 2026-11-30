import { InferSchemaType, Schema, model } from 'mongoose';
import { ROLES } from '../utils/dental';
import { opcionesEsquema } from './opciones';

const usuarioSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** Nunca se devuelve en consultas salvo que se pida con `.select('+passwordHash')`. */
    passwordHash: { type: String, required: true, select: false },
    rol: { type: String, enum: ROLES, required: true },
    /** Solo para usuarios con rol `paciente`: el expediente que pueden consultar. */
    paciente: { type: Schema.Types.ObjectId, ref: 'Paciente', default: null },
  },
  opcionesEsquema,
);

export type UsuarioDoc = InferSchemaType<typeof usuarioSchema>;
export const Usuario = model('Usuario', usuarioSchema);
