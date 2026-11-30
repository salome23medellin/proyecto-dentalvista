import mongoose from 'mongoose';
import { crearApp } from './app';
import { config } from './config';

async function iniciar() {
  await mongoose.connect(config.mongoUri);
  console.log(`✔ MongoDB conectado (${mongoose.connection.name})`);

  const servidor = crearApp().listen(config.puerto, () => {
    console.log(`✔ API de DentalVista en http://localhost:${config.puerto}/api`);
  });

  const apagar = async () => {
    servidor.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', apagar);
  process.on('SIGTERM', apagar);
}

iniciar().catch((err) => {
  console.error('✖ No se pudo iniciar la API:', err.message);
  console.error('  ¿Está corriendo MongoDB? Revisa MONGODB_URI en backend/.env');
  process.exit(1);
});
