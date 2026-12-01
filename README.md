# DentalVista · PMV

Aplicación web para comunicar al paciente la evolución de su tratamiento dental. El dentista registra y **aprueba** cada evolución; el paciente solo ve lo aprobado, y entre citas recibe un recordatorio que no incluye datos clínicos.

> **Demostración con datos ficticios.** Todos los pacientes, citas y registros son inventados. No contiene datos de participantes.

| | |
|---|---|
| **Versión publicada** | `v1.0.0` (se muestra en la franja superior de la app) |
| **Aplicación** | https://proyecto-dentalvista-iq39.vercel.app |
| **API** | https://proyecto-dentalvista-two.vercel.app/api/salud |
| **Video** | _(agregar enlace)_ |

## Hipótesis que evalúa

Si el dentista puede registrar la evolución de una cita con rapidez y el paciente la consulta en una vista clara y aprobada por el profesional, el paciente entiende mejor en qué punto de su tratamiento está y qué sigue, sin exponer datos clínicos en los recordatorios.

## Recorrido central

| Paso | Quién | Entrada | Acción | Resultado comprobable |
|---|---|---|---|---|
| 1 | Dentista | Inicia sesión con correo y contraseña | Abre **Registrar evolución**, llena pieza, procedimiento, estado y siguiente cita | Validación en pantalla si falta un dato o la pieza no es FDI |
| 2 | Dentista | Formulario completo | **Aprobar para paciente** | El odontograma, el avance y la próxima cita se actualizan; queda guardado en MongoDB |
| 3 | Dentista | — | Asigna un PIN y copia o abre el mensaje de WhatsApp | El mensaje solo lleva fecha y enlace `/r/…` (sin diagnóstico ni PIN) |
| 4 | Paciente | Abre el enlace `/r/…` sin sesión | Ve **solo fecha y hora** de la cita | Ningún dato clínico; "Ver mi progreso" pide código + PIN |
| 5 | Paciente | Código de expediente + PIN | **Mi tratamiento** | Ve el avance, el historial aprobado, lo que sigue y las recomendaciones |

**Errores básicos que se manejan:** credenciales incorrectas, límite de intentos de inicio de sesión, campos obligatorios vacíos, pieza dental inválida, foto mayor a 2 MB o de formato no permitido, enlace de recordatorio vencido o inexistente, sesión expirada (cierra sesión automáticamente) y pérdida de conexión con la base de datos.

## Persistencia, límites y trabajo manual

- **Persistencia:** MongoDB Atlas (clúster gratuito M0). Se guardan usuarios, pacientes, evoluciones aprobadas, borradores del dentista, PIN (cifrado con bcrypt) y el token del recordatorio.
- **Límites:**
  - Un dentista ve solo sus pacientes; un paciente, solo su expediente.
  - Foto de máximo 2 MB, guardada en la base de datos (adecuado para un PMV, no para producción).
  - El enlace del recordatorio cambia en cada aprobación; el anterior deja de funcionar.
  - El primer acceso tras un rato sin uso puede tardar unos segundos (arranque del servidor en Vercel).
  - No hay alta de pacientes desde la interfaz.
- **Trabajo manual:**
  - El mensaje de WhatsApp lo envía el dentista a mano (botón que abre WhatsApp o copia el texto); no hay envío automático.
  - El PIN se entrega al paciente en persona, nunca por mensaje.
  - Las cuentas y los pacientes se crean con scripts (`npm run seed`, `npm run crear-usuario`).

## Acceso de prueba

La app requiere cuenta. Las credenciales de prueba **se entregan por el canal privado de revisión**, no se publican aquí.

- **Dentista:** correo + contraseña → pantallas *Odontograma* y *Registrar evolución*.
- **Paciente:** código de expediente (`P-001`) + PIN → pantalla *Mi tratamiento*.

## Ruta de prueba técnica (docente)

1. Abrir `…/api/salud` → debe responder `{"estado":"ok","baseDeDatos":"conectada"}`.
2. Iniciar sesión como dentista.
3. **Registrar evolución:** intentar aprobar vacío (debe marcar errores) y luego llenar y aprobar.
4. Comprobar en **Odontograma** que la pieza cambió de estado y que avanzó el plan.
5. Asignar un PIN y copiar el mensaje del recordatorio; abrir el enlace `/r/…` en una ventana privada (debe mostrar solo fecha y hora).
6. Pulsar **Ver mi progreso**, entrar con código + PIN y comprobar que aparece la evolución aprobada.

La prueba con participantes se documenta por separado en la memoria. Este ensayo interno no prueba demanda, retención ni disposición a pagar.

## Ejecutar en local

Requisitos: Node.js 20 o superior y una base MongoDB (local o Atlas).

```bash
# 1. API
cd backend
npm install
copy .env.example .env     # macOS/Linux: cp .env.example .env
# Edita .env: MONGODB_URI y un JWT_SECRET largo y aleatorio
npm run seed               # carga los datos ficticios (BORRA la base configurada)
npm run dev                # http://localhost:3000/api

# 2. Frontend (en otra terminal, desde la raíz)
npm install
npm start                  # http://localhost:4200 (redirige /api al puerto 3000)
```

**Comprobación:** `npm test` (frontend), `cd backend && npm run typecheck` (API) y abrir http://localhost:4200.

## Despliegue (Vercel)

Son dos proyectos de Vercel conectados al mismo repositorio:

| Proyecto | Root Directory | Preset | Variables de entorno |
|---|---|---|---|
| API | `backend` | Other | `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` |
| Frontend | `./` | Angular | — |

- `backend/api/index.ts` es la función serverless que usa Vercel (en local se usa `backend/src/index.ts`).
- `vercel.json` en la raíz reenvía `/api/*` a la API y sirve la SPA.
- En MongoDB Atlas, *Network Access* debe permitir `0.0.0.0/0`.

## Seguridad

El repositorio **no incluye** `.env`, contraseñas reales, tokens, `node_modules` ni `dist`. Los secretos viven solo en las variables de entorno de Vercel y en el `.env` local (ignorado por git). La base de datos es de demostración, no productiva.

## Tecnologías

Angular 21 · Node.js + Express 5 · MongoDB (Mongoose) · JWT + bcrypt · Zod · Vercel · MongoDB Atlas

Detalle de la API (endpoints y scripts): [backend/README.md](backend/README.md).
