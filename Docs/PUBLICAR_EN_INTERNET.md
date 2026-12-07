# Publicar ServiGo en internet

Al terminar tendrás un enlace (por ejemplo `https://servigo.vercel.app`) que funciona desde cualquier
computador o celular, sin que tu computador esté encendido.

| Parte | Dónde se publica | Costo para empezar |
|---|---|---|
| Base de datos | MongoDB Atlas (la que ya tienes) | Gratis |
| Backend (API) | Render — render.com | Gratis |
| Frontend (la página) | Vercel — vercel.com | Gratis |
| Código | GitHub (repositorio privado) | Gratis |

El proyecto ya está preparado: `render.yaml` (backend) y `frontend/vercel.json` (frontend).

---

## Paso 0. Seguridad antes de publicar

1. En Atlas → **Database Access** → edita tu usuario de base de datos → **Edit Password** → pon una
   contraseña nueva (la anterior se compartió por chat). Guárdala: la usarás en el paso 3.
2. Actualiza esa contraseña también en `backend/.env` (línea `MONGO_URI`) para que siga funcionando en tu PC.

## Paso 1. Permitir que el servidor se conecte a Atlas

Atlas → **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`) → Confirm.
(Render no tiene una IP fija en el plan gratuito; la base sigue protegida por usuario y contraseña.)

## Paso 2. Subir el código a GitHub

1. Crea una cuenta en **github.com** (si no tienes) e instala **GitHub Desktop**: desktop.github.com
2. En GitHub Desktop: **File → Add local repository** → elige la carpeta `ServiGo-Develop`.
   Si dice que no es un repositorio, pulsa **create a repository** → **Create repository**.
3. **Revisa la lista de archivos de la izquierda: NO debe aparecer ningún archivo `.env`** ni carpetas
   `node_modules`. (Están excluidos por `.gitignore`; si aparece alguno, avísame antes de seguir.)
4. Escribe un mensaje (ej. "Versión inicial") → **Commit to main**.
5. **Publish repository** → deja marcada **Keep this code private** → **Publish**.

## Paso 3. Publicar el backend en Render

1. Crea cuenta en **render.com** entrando con tu cuenta de GitHub.
2. **New → Blueprint** → elige el repositorio `ServiGo-Develop` → **Connect**.
3. Render lee `render.yaml` y te pide dos valores:
   - `MONGO_URI`: tu URI de Atlas **con la contraseña nueva**, así:
     `mongodb+srv://TU_USUARIO:CONTRASEÑA_NUEVA@TU_CLUSTER.mongodb.net/servigo?retryWrites=true&w=majority`
   - `FRONTEND_URL`: por ahora escribe `https://example.com` (lo cambias en el paso 5).
4. **Apply**. Espera a que diga **Live** (unos 3–5 minutos).
5. Copia la dirección del servicio, algo como `https://servigo-api-xxxx.onrender.com`.
   Ábrela agregando `/api/` al final: debe mostrar `"API de ServiGo funcionando."`.

## Paso 4. Publicar el frontend en Vercel

1. Crea cuenta en **vercel.com** entrando con GitHub.
2. **Add New → Project** → **Import** el repositorio `ServiGo-Develop`.
3. Configura:
   - **Root Directory**: `frontend` (pulsa *Edit* y elige la carpeta)
   - **Framework Preset**: Vite (lo detecta solo)
   - **Environment Variables**: nombre `VITE_API_URL`, valor `https://servigo-api-xxxx.onrender.com/api`
     (la dirección del paso 3 + `/api`)
4. **Deploy**. Al terminar te da la dirección, por ejemplo `https://servigo-xxxx.vercel.app`.

## Paso 5. Conectar las dos partes

En Render → tu servicio `servigo-api` → **Environment** → cambia `FRONTEND_URL` por la dirección de Vercel
→ **Save changes** (se reinicia solo).

**Listo.** Comparte la dirección de Vercel con tus amigos y con tu cliente.
Las cuentas demo (`Docs/CUENTAS_DEMO.md`) y todo lo que registren se guarda en la misma base de Atlas.

---

## Cómo actualizar la app después de hacer cambios

En GitHub Desktop: escribe un mensaje → **Commit to main** → **Push origin**.
Render y Vercel se actualizan solos en unos minutos.

## Limitaciones del plan gratuito (importante para el cliente)

- **Render se "duerme"** tras 15 minutos sin uso: la primera visita después tarda ~50 segundos en cargar.
  Con el plan **Starter (≈ 7 USD/mes)** queda siempre encendido.
- **Fotos y logos**: en el plan gratuito, las imágenes subidas se borran cuando Render reinicia el servidor.
  Para uso real hay que guardarlas en un servicio externo (por ejemplo Cloudinary, gratis) o usar el plan
  Starter con disco persistente.
- **Correos** (confirmaciones y recuperación de contraseña) requieren configurar `MAIL_USER` y `MAIL_PASS`
  en Render → Environment.
