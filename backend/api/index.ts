import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { crearApp } from '../src/app';
import { config } from '../src/config';

/**
 * Punto de entrada para Vercel (función serverless).
 * En local se sigue usando src/index.ts con `npm run dev`.
 */
const app = crearApp();

// Se reutiliza la conexión entre invocaciones mientras la función siga "caliente".
let conexion: Promise<typeof mongoose> | null = null;

export default async function handler(req: Request, res: Response) {
  try {
    conexion ??= mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
    await conexion;
  } catch (err) {
    conexion = null;
    console.error('✖ No se pudo conectar a MongoDB:', (err as Error).message);
    res.status(500).json({ error: 'No se pudo conectar a la base de datos' });
    return;
  }
  return app(req, res);
}
