/**
 * Crea (o actualiza, si el correo ya existe) un usuario con la contraseña hasheada con bcrypt.
 * No borra nada de la base.
 *
 *   npm run crear-usuario -- "<nombre>" <correo> <password> dentista
 *   npm run crear-usuario -- "<nombre>" <correo> <password> paciente <codigoPaciente>
 *
 * Ejemplos:
 *   npm run crear-usuario -- "Dr. Juan Pérez" juan@correo.com MiClave123! dentista
 *   npm run crear-usuario -- "Ana López" ana@correo.com MiClave123! paciente P-001
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from './config';
import { Paciente } from './models/paciente';
import { Usuario } from './models/usuario';

async function crearUsuario() {
  const [nombre, correo, password, rol, codigoPaciente] = process.argv.slice(2);

  if (!nombre || !correo || !password || !rol) {
    throw new Error(
      'Faltan datos. Uso: npm run crear-usuario -- "<nombre>" <correo> <password> <dentista|paciente> [codigoPaciente]',
    );
  }
  if (rol !== 'dentista' && rol !== 'paciente') {
    throw new Error(`Rol inválido "${rol}". Usa "dentista" o "paciente".`);
  }
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres.');
  }

  await mongoose.connect(config.mongoUri);
  console.log(`Conectado a la base "${mongoose.connection.name}".`);

  // Un usuario paciente debe ligarse a un expediente existente.
  let pacienteId: mongoose.Types.ObjectId | null = null;
  if (rol === 'paciente') {
    if (!codigoPaciente) {
      throw new Error('Para rol "paciente" indica el código del expediente (p. ej. P-001).');
    }
    const paciente = await Paciente.findOne({ codigo: codigoPaciente });
    if (!paciente) {
      throw new Error(`No existe un paciente con código "${codigoPaciente}".`);
    }
    pacienteId = paciente._id;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const correoNormalizado = correo.toLowerCase().trim();
  const existente = await Usuario.exists({ correo: correoNormalizado });

  await Usuario.findOneAndUpdate(
    { correo: correoNormalizado },
    { nombre, correo: correoNormalizado, passwordHash, rol, paciente: pacienteId },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  console.log(`\n✔ Usuario ${existente ? 'actualizado' : 'creado'}:`);
  console.table({ nombre, correo: correoNormalizado, rol, paciente: codigoPaciente ?? '-' });
  await mongoose.disconnect();
}

crearUsuario().catch(async (err) => {
  console.error('✖ Error:', err instanceof Error ? err.message : err);
  await mongoose.disconnect();
  process.exit(1);
});
