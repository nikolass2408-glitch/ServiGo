# ServiGo

Sistema de gestión y reserva de citas para profesionales independientes y pequeños negocios.

## Tecnologías

- Frontend: React
- Backend: Node.js + Express + TypeScript
- Base de datos: MongoDB Atlas
- ODM: Mongoose
- Autenticación: JWT
- Seguridad: bcryptjs + Helmet
- Control de versiones: Git / GitHub

## Arquitectura del backend

```text
backend/
└── src/
    ├── controllers/
    ├── data/
    ├── models/
    ├── repositories/
    ├── routes/
    ├── services/
    ├── middlewares/
    ├── config/
    ├── app.ts
    └── server.ts
```

Flujo:

`Frontend -> Routes -> Controllers -> Services -> Repositories -> Models -> MongoDB`

## Instalación y ejecución (rápido)

Requisitos: **Node.js 20 o superior** y un clúster de **MongoDB Atlas**.

### 1. Instalar todo (una sola vez)

Desde la carpeta raíz del proyecto:

```powershell
npm install
```

Esto instala la raíz, `backend` y `frontend`.

### 2. Configurar la base de datos

Abre `backend/.env` y pega tu URI de Atlas en `MONGO_URI` (Atlas → Connect → Drivers):

```env
MONGO_URI=mongodb+srv://USUARIO:CLAVE@cluster0.xxxxx.mongodb.net/servigo?retryWrites=true&w=majority
MONGO_DB_NAME=servigo
```

Todo (usuarios, empresas, profesionales, servicios, reservas) se guarda en la base `servigo`, aunque la URI no tenga nombre de base o apunte a `admin`. En Atlas → **Network Access** autoriza tu IP. Si la contraseña tiene caracteres especiales, codifícala para URL. `JWT_SECRET` ya viene generado en `backend/.env`; no compartas ese archivo.

### 3. Ejecutar

Desarrollo (backend con recarga automática + frontend Vite), desde la raíz:

```powershell
npm run dev
```

Modo producción local (compila backend y frontend y los sirve):

```powershell
npm start
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000/api/`

También puedes ejecutar cada parte por separado con `npm run dev` / `npm start` dentro de `backend` o `frontend`.

### Empresas y profesionales

En el registro elige **Soy dueño** para crear la cuenta dueña y su primera empresa. Desde `/dueno` el dueño:

- Crea empresas con un asistente de 3 pasos (datos básicos, categorías y servicios, información adicional) y logo.
- **Agrega profesionales directamente** (sin invitaciones por correo): nombre, cargo, especialidad, teléfono, foto, días y horario de atención y servicios que ofrece. Quedan disponibles para reservas al instante.
- Si al profesional se le asigna correo y contraseña, puede iniciar sesión como **Profesional**; si no, el dueño lo gestiona.
- Administra servicios, horarios de la empresa y consulta las reservas.

### Agendar (cliente)

El cliente elige un servicio, selecciona el profesional (foto, especialidad, calificación) y ve su disponibilidad semanal en un calendario para escoger la hora.

### Catálogo de pruebas (opcional)

Con `ALLOW_SERVIGO_TEST_SEED=true` y `SERVIGO_TEST_ACCOUNT_PASSWORD=...` (mínimo 12 caracteres) en `backend/.env`, ejecuta `npm run seed` desde la raíz. Nunca lo ejecutes contra producción.

### Configuración opcional

Zona horaria por defecto `America/Bogota`. Para correos (confirmaciones, recordatorios, recuperación de contraseña) configura `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS` y `MAIL_FROM` en `backend/.env`. Si tu red no resuelve Atlas, agrega `DNS_SERVERS=1.1.1.1,8.8.8.8`. Las imágenes se guardan en `backend/uploads`.
## Seguridad

- Contraseñas con mínimo 8 caracteres, mayúscula, minúscula y número.
- Contraseñas almacenadas con hash bcrypt.
- JWT para autenticación.
- Las sesiones no caducan por tiempo de forma predeterminada; el usuario puede cerrarlas manualmente. Para habilitar caducidad, configura `JWT_EXPIRES_IN` (por ejemplo, `7d`).
- Middleware de autenticación.
- Middleware de autorización por roles: `ADMIN`, `DUENO`, `PRO` (profesional), `CLI`.
- Protección de endpoints privados.
- Separación de responsabilidades por capas.

## API base

`http://localhost:3000/api/`

### Autenticación

- `POST /registro/`
- `POST /login/`
- `GET /usuarios/` — ADMIN

### Profesionales

- `GET /profesionales/`
- `POST /profesionales/`
- `POST /profesionales/imagen/` — profesional autenticado, multipart con campo `imagen`
- `GET /profesional/:profesionalId/clientes/`

### Servicios

- `GET /servicios/`
- `POST /servicios/`

### Horarios

- `GET /horarios/`
- `POST /horarios/`
- `PATCH /horarios/:id/modificar/`

### Reservas

- `POST /reservas/`
- `GET /reservas/lista/`
- `GET /reservas/historial/`
- `GET /reservas/disponibilidad/?profesional=ID&fecha=YYYY-MM-DD`
- `GET /reservas/:id/`
- `PATCH /reservas/:id/confirmar/`
- `PATCH /reservas/:id/cancelar/`
- `PATCH /reservas/:id/reprogramar/`
- `PATCH /reservas/:id/rechazar/`
- `GET /profesional/:profesionalId/clientes/:clienteId/historial/`

La base de datos crea al iniciar un índice único por minuto ocupado de cada profesional. Así evita reservas solapadas incluso si llegan solicitudes simultáneas; al cancelar o rechazar una reserva, sus minutos quedan disponibles.

### Notificaciones

- `GET /clientes/:id/`
- `GET /notificaciones/:usuarioId/`
- `POST /reservas/:id/recordatorio/`

Los recordatorios automáticos se generan una hora antes de cada cita activa y no requieren que el cliente los solicite manualmente.

### Estadísticas

- `GET /profesional/:profesionalId/estadisticas/resumen/`
- `GET /profesional/:profesionalId/estadisticas/servicios/`
- `GET /profesional/:profesionalId/estadisticas/completadas/`
- `GET /profesional/:profesionalId/estadisticas/ingresos/`

Para endpoints protegidos usar:

`Authorization: Bearer <TOKEN>`
