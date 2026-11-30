import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config';
import { Rol } from '../utils/dental';
import { HttpError } from '../utils/errores';

/** Datos del usuario que viajan dentro del token JWT. */
export interface UsuarioSesion {
  id: string;
  nombre: string;
  rol: Rol;
  pacienteId: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: UsuarioSesion;
    }
  }
}

export function firmarToken(usuario: UsuarioSesion): string {
  return jwt.sign(usuario, config.jwtSecret, {
    expiresIn: config.jwtExpira as jwt.SignOptions['expiresIn'],
  });
}

/** Exige un token válido en `Authorization: Bearer <token>`. */
export function requiereAuth(req: Request, _res: Response, next: NextFunction): void {
  const encabezado = req.headers.authorization;
  if (!encabezado?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Inicia sesión para continuar');
  }
  try {
    const p = jwt.verify(encabezado.slice(7), config.jwtSecret) as JwtPayload & UsuarioSesion;
    req.usuario = { id: p.id, nombre: p.nombre, rol: p.rol, pacienteId: p.pacienteId ?? null };
  } catch {
    throw new HttpError(401, 'Tu sesión expiró o no es válida. Inicia sesión de nuevo');
  }
  next();
}

/** Restringe la ruta a ciertos roles. Usar después de `requiereAuth`. */
export function soloRol(...roles: Rol[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      throw new HttpError(403, 'No tienes permiso para realizar esta acción');
    }
    next();
  };
}

/** El usuario de la sesión. Lanza 401 si la ruta no pasó por `requiereAuth`. */
export function usuarioDe(req: Request): UsuarioSesion {
  if (!req.usuario) throw new HttpError(401, 'Inicia sesión para continuar');
  return req.usuario;
}
