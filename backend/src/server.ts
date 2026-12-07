import dotenv from "dotenv";
import path from "path";
import { randomBytes } from "crypto";

// Carga backend/.env (y como respaldo un .env en la raíz del proyecto).
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
process.env.TZ = process.env.TZ || "America/Bogota";

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    console.error("Falta JWT_SECRET en backend/.env");
    process.exit(1);
  }
  process.env.JWT_SECRET = randomBytes(48).toString("hex");
  console.warn("[AVISO] JWT_SECRET no está en backend/.env; se generó uno temporal (las sesiones se cierran al reiniciar).");
}

import { connectDatabase } from "./config/database";
import { iniciarProgramadorRecordatorios } from "./services/recordatorio.scheduler";

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  if (!process.env.MONGO_URI || process.env.MONGO_URI.includes("<")) {
    throw new Error(
      "Configura MONGO_URI en backend/.env con la URI de tu clúster de MongoDB Atlas " +
      "(ejemplo: mongodb+srv://USUARIO:CLAVE@cluster0.xxxxx.mongodb.net/servigo?retryWrites=true&w=majority)."
    );
  }

  await connectDatabase();
  iniciarProgramadorRecordatorios();

  const app = (await import("./app")).default;

  const server = app.listen(PORT, () => {
    console.log(`ServiGo API ejecutándose en http://localhost:${PORT}/api/`);
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`El puerto ${PORT} ya está en uso. Cierra la otra terminal que ejecuta el backend o cambia PORT en backend/.env.`);
      process.exit(1);
    }
    throw error;
  });
}

startServer().catch((error) => {
  console.error("No se pudo iniciar ServiGo:", error?.message || error);
  if (String(error?.message || "").match(/whitelist|IP|ENOTFOUND|timed out|Server selection/i)) {
    console.error("Revisa que tu IP esté autorizada en MongoDB Atlas (Network Access) y que la URI sea correcta.");
  }
  process.exit(1);
});
