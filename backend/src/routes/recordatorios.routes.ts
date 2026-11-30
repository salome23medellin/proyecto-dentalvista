import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Paciente } from '../models/paciente';
import { HttpError } from '../utils/errores';

/**
 * Recordatorio público (Figura 4): se abre desde el enlace que recibe el paciente, SIN iniciar sesión.
 * Solo expone la fecha de la próxima cita, el siguiente paso y las indicaciones "antes de acudir".
 * Nunca devuelve el nombre, el odontograma, el historial ni fotografías: eso exige autenticarse con PIN.
 */
export const recordatoriosRouter = Router();

recordatoriosRouter.use(
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }),
);

/** GET /api/recordatorios/:token → { codigo, tratamiento, proximaCita, antesDeAcudir } */
recordatoriosRouter.get('/:token', async (req, res) => {
  const token = String(req.params.token);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new HttpError(404, 'Recordatorio no encontrado');

  const paciente = await Paciente.findOne({ recordatorioToken: token }).select(
    'codigo tratamiento proximaCita antesDeAcudir',
  );
  if (!paciente) {
    throw new HttpError(404, 'Este recordatorio ya no está disponible. Pide a tu consultorio uno nuevo');
  }

  res.json({
    codigo: paciente.codigo,
    tratamiento: paciente.tratamiento,
    proximaCita: paciente.proximaCita,
    antesDeAcudir: paciente.antesDeAcudir,
  });
});
