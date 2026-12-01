import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Paciente } from '../models/paciente';
import { HttpError } from '../utils/errores';

/**
 * Recordatorio público (Figura 4): se abre desde el enlace que recibe el paciente, SIN iniciar sesión.
 * Solo expone la FECHA y la HORA de la próxima cita (más el código, para prellenar el login).
 * Nunca devuelve el nombre, el tratamiento, la pieza, el siguiente paso, el historial ni fotografías:
 * cualquier dato clínico exige autenticarse con código + PIN.
 */
export const recordatoriosRouter = Router();

recordatoriosRouter.use(
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }),
);

/** GET /api/recordatorios/:token → { codigo, proximaCita: { fecha, hora } | null } */
recordatoriosRouter.get('/:token', async (req, res) => {
  const token = String(req.params.token);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new HttpError(404, 'Recordatorio no encontrado');

  const paciente = await Paciente.findOne({ recordatorioToken: token }).select('codigo proximaCita');
  if (!paciente) {
    throw new HttpError(404, 'Este recordatorio ya no está disponible. Pide a tu consultorio uno nuevo');
  }

  const cita = paciente.proximaCita;
  res.json({
    codigo: paciente.codigo,
    proximaCita: cita ? { fecha: cita.fecha, hora: cita.hora } : null,
  });
});
