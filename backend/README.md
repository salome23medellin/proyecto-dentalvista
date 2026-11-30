# DentalVista API

API REST de DentalVista hecha con **Node.js + Express + MongoDB (Mongoose)**. Usa autenticación con JWT y roles `dentista` / `paciente`.

## Requisitos

- Node.js 20 o superior
- MongoDB corriendo en `mongodb://127.0.0.1:27017` (o cambia `MONGODB_URI` en `.env`)

## Primer uso

```bash
cd backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env  → luego cambia JWT_SECRET
npm run seed              # carga los DATOS FICTICIOS (borra la base "dentalvista")
npm run dev               # API en http://localhost:3000/api
```

Usuarios de prueba que crea `npm run seed`:

| Rol | Correo | Contraseña |
|---|---|---|
| Dentista | dentista@dentalvista.test | Dentista123! |
| Paciente | paciente@dentalvista.test | Paciente123! |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Inicia la API y la reinicia al guardar cambios |
| `npm run seed` | Borra y vuelve a cargar los datos ficticios |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm run typecheck` | Revisa tipos sin compilar |

## Endpoints

Todas las rutas, excepto `login` y `salud`, requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/salud` | — | Estado de la API y de la base de datos |
| POST | `/api/auth/login` | — | `{ correo, password }` → `{ token, usuario }` |
| GET | `/api/auth/me` | ambos | Usuario de la sesión |
| GET | `/api/pacientes` | dentista | Pacientes asignados |
| GET | `/api/pacientes/:id` | ambos* | Expediente: odontograma, avance, próxima cita, recomendaciones |
| GET | `/api/pacientes/:id/evoluciones` | ambos* | Historial aprobado |
| GET | `/api/pacientes/:id/borrador` | dentista | Borrador guardado (o `null`) |
| PUT | `/api/pacientes/:id/borrador` | dentista | Guarda el borrador (no visible para el paciente) |
| POST | `/api/pacientes/:id/evoluciones` | dentista | Aprueba la evolución y actualiza odontograma, avance y próxima cita |

\* Un paciente solo puede consultar su propio expediente; un dentista, solo los pacientes que tiene asignados.

## Estructura

```
src/
  index.ts              arranque: conecta a MongoDB y levanta el servidor
  app.ts                configuración de Express (seguridad, CORS, rutas)
  config.ts             variables de entorno
  seed.ts               datos ficticios
  models/               esquemas de Mongoose: Usuario, Paciente, Evolucion
  routes/               auth y pacientes
  middleware/           autenticación por JWT/roles y manejo de errores
  utils/                validación con Zod, constantes dentales, errores
```

## Seguridad y privacidad

- Las contraseñas se guardan cifradas con bcrypt; el inicio de sesión tiene límite de intentos.
- El borrador del profesional nunca se envía al paciente.
- La fotografía solo se guarda y publica si se registró el consentimiento.
- Para este prototipo las fotos se guardan dentro de MongoDB (máx. 2 MB). En producción conviene usar GridFS o un almacenamiento de archivos.
- No subas `.env` a git (ya está en `.gitignore`).
