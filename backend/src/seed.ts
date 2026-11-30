/**
 * Carga los DATOS FICTICIOS del prototipo en MongoDB.
 * ⚠ Borra los usuarios, pacientes y evoluciones existentes en la base configurada.
 *
 *   npm run seed
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from './config';
import { Evolucion } from './models/evolucion';
import { Paciente } from './models/paciente';
import { Usuario } from './models/usuario';

const CREDENCIALES = {
  dentista: { correo: 'dentista@dentalvista.test', password: 'Dentista123!' },
  paciente: { correo: 'paciente@dentalvista.test', password: 'Paciente123!' },
  /** Acceso del paciente con código de expediente + PIN. */
  pinPaciente: { codigo: 'P-001', pin: '1234' },
};

async function seed() {
  await mongoose.connect(config.mongoUri);
  console.log(`Conectado a ${mongoose.connection.name}. Limpiando colecciones…`);

  await Promise.all([Usuario.deleteMany({}), Paciente.deleteMany({}), Evolucion.deleteMany({})]);
  await Promise.all([Usuario.syncIndexes(), Paciente.syncIndexes(), Evolucion.syncIndexes()]);

  const dentista = await Usuario.create({
    nombre: 'Dra. Ficticia',
    correo: CREDENCIALES.dentista.correo,
    passwordHash: await bcrypt.hash(CREDENCIALES.dentista.password, 10),
    rol: 'dentista',
  });

  const paciente = await Paciente.create({
    codigo: CREDENCIALES.pinPaciente.codigo,
    pinHash: await bcrypt.hash(CREDENCIALES.pinPaciente.pin, 10),
    nombre: 'Paciente Ficticio',
    tratamiento: 'rehabilitación dental',
    dentista: dentista._id,
    pasosTotales: 11,
    pasosCompletados: 5,
    piezas: [
      { numero: 16, estado: 'atendido' },
      { numero: 15, estado: 'en-proceso' },
      { numero: 26, estado: 'atendido' },
      { numero: 36, estado: 'en-proceso' },
    ],
    proximaCita: { descripcion: 'Revisión de pieza 36', pieza: 36, fecha: '2026-09-25', hora: '16:00' },
    recomendaciones: [
      'Cepillado indicado',
      'Evitar alimento duro 24 h',
      'Contactar al consultorio ante dolor',
    ],
    antesDeAcudir: [
      'Llevar estudios solicitados, si aplica.',
      'Seguir las indicaciones entregadas por el dentista.',
    ],
  });

  await Usuario.create({
    nombre: 'Paciente Ficticio',
    correo: CREDENCIALES.paciente.correo,
    passwordHash: await bcrypt.hash(CREDENCIALES.paciente.password, 10),
    rol: 'paciente',
    paciente: paciente._id,
  });

  const base = { paciente: paciente._id, registradaPor: dentista._id, estado: 'atendido' as const };
  await Evolucion.create([
    {
      ...base,
      pieza: null,
      procedimiento: 'Diagnóstico',
      resumen: 'Fotografías y plan',
      fecha: '2026-08-29',
      siguientePaso: 'Limpieza de control',
      consentimientoFoto: true,
    },
    {
      ...base,
      pieza: 16,
      procedimiento: 'Limpieza y revisión',
      resumen: 'Limpieza y revisión',
      fecha: '2026-09-05',
      siguientePaso: 'Restauración de pieza 26',
    },
    {
      ...base,
      pieza: 26,
      procedimiento: 'Restauración',
      resumen: 'Restauración completada',
      fecha: '2026-09-12',
      siguientePaso: 'Revisión de pieza 36',
      notaPaciente: 'Se terminó la restauración. En la siguiente cita se revisará la pieza 36.',
      consentimientoFoto: true,
    },
  ]);

  console.log('\n✔ Datos ficticios cargados. Usuarios de prueba:');
  console.table(CREDENCIALES);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('✖ Error al cargar datos:', err);
  await mongoose.disconnect();
  process.exit(1);
});
