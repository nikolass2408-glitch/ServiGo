import { randomUUID } from "crypto";
import { Response } from "express";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { AuthRequest } from "../middlewares/auth.middleware";
import { EmpresaService } from "../services/empresa.service";
import { detectarTipoImagen, tipoPermitido } from "../utils/imageUpload.rules";

const uploadsRoot = path.resolve(__dirname, "../../uploads");

async function guardarImagen(req: AuthRequest, carpeta: "logos" | "profiles") {
  const archivo = req.file;
  if (!archivo) throw Object.assign(new Error("Selecciona un archivo de imagen."), { statusCode: 400 });
  const tipo = detectarTipoImagen(archivo.buffer);
  if (!tipo || !tipoPermitido(archivo.mimetype, tipo)) {
    throw Object.assign(new Error("El archivo no es una imagen PNG, JPEG o WebP válida."), { statusCode: 400 });
  }
  const directorio = path.join(uploadsRoot, carpeta);
  const nombreArchivo = `${randomUUID()}.${tipo}`;
  await mkdir(directorio, { recursive: true });
  await writeFile(path.join(directorio, nombreArchivo), archivo.buffer, { flag: "wx" });
  return `/uploads/${carpeta}/${nombreArchivo}`;
}

async function borrarImagenAnterior(ruta: string | undefined) {
  if (!ruta || !ruta.startsWith("/uploads/")) return;
  const destino = path.join(uploadsRoot, path.basename(path.dirname(ruta)), path.basename(ruta));
  await unlink(destino).catch(() => undefined);
}

export class EmpresaController {
  static async panel(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.obtenerPanel(String(req.user?.id)));
  }

  static async crear(req: AuthRequest, res: Response) {
    res.status(201).json(await EmpresaService.crearEmpresa(String(req.user?.id), req.body));
  }

  static async actualizar(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.actualizarEmpresa(String(req.user?.id), String(req.params.empresaId), req.body));
  }

  static async eliminar(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.eliminarEmpresa(String(req.user?.id), String(req.params.empresaId)));
  }

  static async actualizarHorario(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.actualizarHorarioEmpresa(
      String(req.user?.id),
      String(req.params.empresaId),
      req.body?.horarioEmpresa
    ));
  }

  static async subirLogo(req: AuthRequest, res: Response) {
    const empresa = await EmpresaService.empresaDelDueno(String(req.user?.id), String(req.params.empresaId));
    const imagen = await guardarImagen(req, "logos");
    const anterior = empresa.imagen;
    empresa.imagen = imagen;
    await empresa.save();
    await borrarImagenAnterior(anterior);
    res.json({ imagen });
  }

  static async crearProfesional(req: AuthRequest, res: Response) {
    res.status(201).json(await EmpresaService.crearProfesional(
      String(req.user?.id),
      String(req.params.empresaId),
      req.body
    ));
  }

  static async actualizarProfesional(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.actualizarProfesional(
      String(req.user?.id),
      String(req.params.empresaId),
      String(req.params.profesionalId),
      req.body
    ));
  }

  static async quitarProfesional(req: AuthRequest, res: Response) {
    res.json(await EmpresaService.quitarProfesional(
      String(req.user?.id),
      String(req.params.empresaId),
      String(req.params.profesionalId)
    ));
  }

  static async subirFotoProfesional(req: AuthRequest, res: Response) {
    const { profesional } = await EmpresaService.membresiaDelDueno(
      String(req.user?.id),
      String(req.params.empresaId),
      String(req.params.profesionalId)
    );
    const imagen = await guardarImagen(req, "profiles");
    const anterior = profesional.imagen;
    profesional.imagen = imagen;
    await profesional.save();
    await borrarImagenAnterior(anterior);
    res.json({ imagen });
  }
}
