import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config';
import { manejadorErrores, rutaNoEncontrada } from './middleware/errores';
import { authRouter } from './routes/auth.routes';
import { pacientesRouter } from './routes/pacientes.routes';
import { recordatoriosRouter } from './routes/recordatorios.routes';

export function crearApp() {
  const app = express();

  app.disable('x-powered-by');
  // Detrás del proxy de Vercel: usa la IP real del cliente (necesario para express-rate-limit).
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigen }));
  // 4 MB para permitir una fotografía de hasta ~2 MB en base64.
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/salud', (_req, res) => {
    res.json({
      estado: 'ok',
      baseDeDatos: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada',
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/pacientes', pacientesRouter);
  app.use('/api/recordatorios', recordatoriosRouter);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
