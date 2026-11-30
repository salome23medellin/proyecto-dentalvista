import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { firmarToken, requiereAuth, usuarioDe, UsuarioSesion } from '../middleware/auth';
import { Paciente } from '../models/paciente';
import { Usuario } from '../models/usuario';
import { HttpError, validar } from '../utils/errores';
import { loginPinSchema, loginSchema } from '../utils/validacion';

export const authRouter = Router();

/** Máximo 10 intentos FALLIDOS de inicio de sesión cada 15 minutos por IP (los exitosos no cuentan). */
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo' },
});

// Hash ficticio: se compara aunque el correo no exista para no revelar qué correos están registrados.
const HASH_FICTICIO = bcrypt.hashSync('contraseña-inexistente', 10);

/** POST /api/auth/login → { token, usuario } */
authRouter.post('/login', limiteLogin, async (req, res) => {
  const { correo, password } = validar(loginSchema, req.body);

  const usuario = await Usuario.findOne({ correo }).select('+passwordHash');
  const valida = await bcrypt.compare(password, usuario?.passwordHash ?? HASH_FICTICIO);
  if (!usuario || !valida) {
    throw new HttpError(401, 'Correo o contraseña incorrectos');
  }

  const sesion: UsuarioSesion = {
    id: String(usuario._id),
    nombre: usuario.nombre,
    rol: usuario.rol,
    pacienteId: usuario.paciente ? String(usuario.paciente) : null,
  };
  res.json({ token: firmarToken(sesion), usuario: sesion });
});

/**
 * POST /api/auth/login-pin → { token, usuario }
 * Acceso del paciente con el código de su expediente (p. ej. P-002) y el PIN que le asignó su dentista.
 */
authRouter.post('/login-pin', limiteLogin, async (req, res) => {
  const { codigo, pin } = validar(loginPinSchema, req.body);

  const paciente = await Paciente.findOne({ codigo }).select('+pinHash');
  const valido = await bcrypt.compare(pin, paciente?.pinHash ?? HASH_FICTICIO);
  if (!paciente || !paciente.pinHash || !valido) {
    throw new HttpError(401, 'Código de paciente o PIN incorrectos');
  }

  // Si el paciente también tiene cuenta con correo, se usa la misma identidad.
  const cuenta = await Usuario.findOne({ rol: 'paciente', paciente: paciente._id }).select('_id');
  const sesion: UsuarioSesion = {
    id: String(cuenta?._id ?? paciente._id),
    nombre: paciente.nombre,
    rol: 'paciente',
    pacienteId: String(paciente._id),
  };
  res.json({ token: firmarToken(sesion), usuario: sesion });
});

/** GET /api/auth/me → datos de la sesión actual */
authRouter.get('/me', requiereAuth, (req, res) => {
  res.json({ usuario: usuarioDe(req) });
});
