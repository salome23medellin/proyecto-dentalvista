import { z } from 'zod';

/** Error con código HTTP que el manejador global convierte en respuesta JSON. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly detalles?: unknown,
  ) {
    super(message);
  }
}

/** Valida `datos` con un esquema Zod o lanza un 400 con la lista de campos inválidos. */
export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.infer<T> {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    throw new HttpError(
      400,
      'Datos inválidos',
      resultado.error.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
    );
  }
  return resultado.data;
}
