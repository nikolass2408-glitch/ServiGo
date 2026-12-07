import { Router } from "express";
import { EmpresaController } from "../controllers/empresa.controller";
import { authenticateToken } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { uploadProfileImage } from "../middlewares/profileImageUpload.middleware";
import { ROLES } from "../data/roles";

const router = Router();
const dueno = [authenticateToken, authorizeRoles(ROLES.DUENO)];

router.get("/empresa/panel/", ...dueno, EmpresaController.panel);
router.post("/empresa/", ...dueno, EmpresaController.crear);
router.patch("/empresa/:empresaId/", ...dueno, EmpresaController.actualizar);
router.delete("/empresa/:empresaId/", ...dueno, EmpresaController.eliminar);
router.patch("/empresa/:empresaId/horario/", ...dueno, EmpresaController.actualizarHorario);
router.post("/empresa/:empresaId/imagen/", ...dueno, uploadProfileImage.single("imagen"), EmpresaController.subirLogo);

// Profesionales: el dueño los carga directamente (sin invitación por correo).
router.post("/empresa/:empresaId/profesionales/", ...dueno, EmpresaController.crearProfesional);
router.patch("/empresa/:empresaId/profesionales/:profesionalId/", ...dueno, EmpresaController.actualizarProfesional);
router.delete("/empresa/:empresaId/profesionales/:profesionalId/", ...dueno, EmpresaController.quitarProfesional);
router.post(
  "/empresa/:empresaId/profesionales/:profesionalId/imagen/",
  ...dueno,
  uploadProfileImage.single("imagen"),
  EmpresaController.subirFotoProfesional
);

export default router;
