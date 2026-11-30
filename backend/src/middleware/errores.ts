import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../utils/errores';

export function rutaNoEncontrada(req: Request): never {
  throw new HttpError(404, `No existe la ruta ${req.method} ${req.originalUrl}`);
}

/** Convierte cualquier error en una respuesta JSON `{ mensaje, detalles? }`. */
export function manejadorErrores(
  err: unknown,
  _req: Request,
  res: Response,
  // Express identifica el manejador de errores por tener 4 parámetros.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ mensaje: err.message, detalles: err.detalles });
    return;
  }
  if (err instanceof mongoose.Error.CastError || err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ mensaje: 'Datos inválidos' });
    return;
  }
  const tipo = (err as { type?: string })?.type;
  if (tipo === 'entity.too.large') {
    res.status(413).json({ mensaje: 'La solicitud es demasiado grande (revisa el tamaño de la foto)' });
    return;
  }
  if (tipo === 'entity.parse.failed') {
    res.status(400).json({ mensaje: 'El cuerpo de la solicitud no es JSON válido' });
    return;
  }

  console.error(err);
  res.status(500).json({ mensaje: 'Error interno del servidor' });
}
