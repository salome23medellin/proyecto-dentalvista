import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { Request, Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { requiereAuth, soloRol, usuarioDe } from '../middleware/auth';
import { Evolucion } from '../models/evolucion';
import { Paciente } from '../models/paciente';
import { HttpError, validar } from '../utils/errores';
import { asignarPinSchema, borradorSchema, registroSchema } from '../utils/validacion';

/** Token imposible de adivinar para el enlace público del recordatorio. */
export function nuevoTokenRecordatorio(): string {
  return randomBytes(24).toString('base64url');
}

export const pacientesRouter = Router();
pacientesRouter.use(requiereAuth);

/**
 * Carga el paciente `id` comprobando que el usuario puede verlo:
 * - un paciente solo su propio expediente;
 * - un dentista solo los pacientes que tiene asignados.
 */
async function pacienteAutorizado(req: Request, conBorrador = false) {
  const id = String(req.params.id);
  const usuario = usuarioDe(req);
  if (!isValidObjectId(id)) throw new HttpError(404, 'Paciente no encontrado');

  if (usuario.rol === 'paciente' && usuario.pacienteId !== id) {
    throw new HttpError(403, 'Solo puedes consultar tu propio tratamiento');
  }

  const consulta = Paciente.findById(id);
  if (conBorrador) consulta.select('+borrador');
  const paciente = await consulta;

  if (!paciente) throw new HttpError(404, 'Paciente no encontrado');
  if (usuario.rol === 'dentista' && String(paciente.dentista) !== usuario.id) {
    throw new HttpError(403, 'Este paciente no está asignado a tu cuenta');
  }
  return paciente;
}

/** GET /api/pacientes → pacientes asignados al dentista */
pacientesRouter.get('/', soloRol('dentista'), async (req, res) => {
  const pacientes = await Paciente.find({ dentista: usuarioDe(req).id })
    .select('codigo nombre tratamiento pasosTotales pasosCompletados proximaCita')
    .sort({ codigo: 1 });
  res.json(pacientes);
});

/** GET /api/pacientes/:id → expediente: odontograma, avance, próxima cita, recomendaciones */
pacientesRouter.get('/:id', async (req, res) => {
  res.json(await pacienteAutorizado(req));
});

/** GET /api/pacientes/:id/evoluciones → historial aprobado, del más reciente al más antiguo */
pacientesRouter.get('/:id/evoluciones', async (req, res) => {
  const paciente = await pacienteAutorizado(req);
  const evoluciones = await Evolucion.find({ paciente: paciente._id, aprobada: true })
    .select('-registradaPor')
    .sort({ fecha: -1, createdAt: -1 });
  res.json(evoluciones);
});

/** GET /api/pacientes/:id/borrador → borrador del profesional (o `null`) */
pacientesRouter.get('/:id/borrador', soloRol('dentista'), async (req, res) => {
  const paciente = await pacienteAutorizado(req, true);
  res.json(paciente.get('borrador') ?? null);
});

/** PUT /api/pacientes/:id/borrador → guarda el borrador (no visible para el paciente) */
pacientesRouter.put('/:id/borrador', soloRol('dentista'), async (req, res) => {
  const datos = validar(borradorSchema, req.body);
  const paciente = await pacienteAutorizado(req);
  await Paciente.updateOne({ _id: paciente._id }, { $set: { borrador: datos } });
  res.json(datos);
});

/** PUT /api/pacientes/:id/pin → el dentista asigna o cambia el PIN de acceso del paciente */
pacientesRouter.put('/:id/pin', soloRol('dentista'), async (req, res) => {
  const { pin } = validar(asignarPinSchema, req.body);
  const paciente = await pacienteAutorizado(req);
  await Paciente.updateOne({ _id: paciente._id }, { $set: { pinHash: await bcrypt.hash(pin, 10) } });
  res.json({ tienePin: true });
});

/**
 * GET /api/pacientes/:id/recordatorio → { token, tienePin }
 * Token del enlace público del recordatorio; se crea si todavía no existe.
 */
pacientesRouter.get('/:id/recordatorio', soloRol('dentista'), async (req, res) => {
  const { _id } = await pacienteAutorizado(req);
  const paciente = await Paciente.findById(_id).select('+recordatorioToken +pinHash');
  if (!paciente) throw new HttpError(404, 'Paciente no encontrado');
  if (!paciente.recordatorioToken) {
    paciente.recordatorioToken = nuevoTokenRecordatorio();
    await paciente.save();
  }
  res.json({ token: paciente.recordatorioToken, tienePin: Boolean(paciente.pinHash) });
});

/**
 * POST /api/pacientes/:id/evoluciones → aprueba una evolución para el paciente.
 * Actualiza el odontograma, el avance del plan y la próxima cita, y descarta el borrador.
 */
pacientesRouter.post('/:id/evoluciones', soloRol('dentista'), async (req, res) => {
  const datos = validar(registroSchema, req.body);
  const paciente = await pacienteAutorizado(req);

  const evolucion = await Evolucion.create({
    paciente: paciente._id,
    registradaPor: usuarioDe(req).id,
    pieza: datos.pieza,
    procedimiento: datos.procedimiento,
    resumen:
      datos.estado === 'en-proceso' ? `${datos.procedimiento} en proceso` : datos.procedimiento,
    estado: datos.estado,
    fecha: datos.fecha,
    siguientePaso: datos.siguientePaso,
    notaPaciente: datos.notaPaciente,
    // La fotografía solo se guarda y publica si hay consentimiento registrado.
    foto: datos.consentimientoFoto ? datos.foto : null,
    consentimientoFoto: datos.consentimientoFoto,
  });

  // Odontograma
  const pieza = paciente.piezas.find((p) => p.numero === datos.pieza);
  const estadoPrevio = pieza?.estado ?? 'pendiente';
  if (pieza) pieza.estado = datos.estado;
  else paciente.piezas.push({ numero: datos.pieza, estado: datos.estado });

  // Avance del plan: cuenta un paso cuando una pieza pasa a "atendido"
  if (datos.estado === 'atendido' && estadoPrevio !== 'atendido') {
    paciente.pasosCompletados = Math.min(paciente.pasosCompletados + 1, paciente.pasosTotales);
  }

  // Próxima cita
  const piezaSiguiente = Number(datos.siguientePaso.match(/pieza (\d{2})/i)?.[1]) || null;
  paciente.set('proximaCita', {
    descripcion: datos.siguientePaso,
    pieza: piezaSiguiente,
    fecha: datos.siguienteFecha,
    hora: datos.siguienteHora,
  });

  paciente.set('borrador', null);
  // Nuevo enlace de recordatorio: el anterior deja de funcionar.
  const recordatorioToken = nuevoTokenRecordatorio();
  paciente.set('recordatorioToken', recordatorioToken);
  await paciente.save();

  const { recordatorioToken: _token, ...datosPaciente } = paciente.toJSON();
  res.status(201).json({ evolucion, paciente: datosPaciente, recordatorio: { token: recordatorioToken } });
});
