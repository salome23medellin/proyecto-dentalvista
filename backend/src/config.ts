import 'dotenv/config';

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Revisa el archivo backend/.env`);
  }
  return valor;
}

export const config = {
  puerto: Number(process.env.PORT ?? 3000),
  mongoUri: requerida('MONGODB_URI'),
  jwtSecret: requerida('JWT_SECRET'),
  jwtExpira: process.env.JWT_EXPIRES_IN ?? '8h',
  corsOrigen: process.env.CORS_ORIGIN ?? 'http://localhost:4200',
};
