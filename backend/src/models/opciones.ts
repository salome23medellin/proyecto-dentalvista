/**
 * Opciones comunes de los esquemas: fechas de creación/actualización y
 * salida JSON con `id` en lugar de `_id` y sin `__v`.
 */
export const opcionesEsquema = {
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(_doc: unknown, ret: Record<string, unknown>) {
      ret.id = String(ret._id);
      delete ret._id;
      return ret;
    },
  },
};
