import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { Empresa } from "../models/Empresa";
import { EmpresaProfesional } from "../models/EmpresaProfesional";
import { Profesional } from "../models/Profesional";
import { Servicio } from "../models/Servicio";
import { Usuario } from "../models/Usuario";
import { Horario } from "../models/Horario";
import { Reserva } from "../models/Reserva";
import { ROLES } from "../data/roles";
import { TIPOS_NEGOCIO } from "../data/tiposNegocio";
import { validarPassword } from "./password.rules";
import { HORARIO_EMPRESA_EJEMPLO, validarHorarioEmpresa } from "./empresa.horario";

const errorConEstado = (mensaje: string, statusCode: number) =>
  Object.assign(new Error(mensaje), { statusCode });

const crearSlug = (valor: string) =>
  valor.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const texto = (valor: unknown) => String(valor ?? "").trim();
const esEmail = (valor: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
const esHora = (valor: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
const aMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

const tipoNegocioValido = (valor: unknown) => {
  const tipo = texto(valor).toUpperCase();
  return (TIPOS_NEGOCIO as readonly string[]).includes(tipo) ? tipo : "OTRO";
};

const limpiarCategorias = (valor: unknown) =>
  Array.isArray(valor)
    ? [...new Set(valor.map((item) => texto(item)).filter(Boolean))].slice(0, 20)
    : [];

interface ServicioEntrada {
  nombre: string;
  descripcion: string;
  precio: number;
  duracion: number;
}

function validarServicios(valor: unknown): ServicioEntrada[] {
  if (!Array.isArray(valor)) return [];
  return valor.map((item: any) => {
    const nombre = texto(item?.nombre);
    const precio = Number(item?.precio);
    const duracion = Number(item?.duracion);
    if (!nombre || !Number.isFinite(precio) || precio < 0 || !Number.isInteger(duracion) || duracion < 1) {
      throw errorConEstado("Cada servicio necesita nombre, precio (>= 0) y duración en minutos.", 400);
    }
    return { nombre, descripcion: texto(item?.descripcion), precio, duracion };
  });
}

function validarDisponibilidad(datos: any) {
  const dias = Array.isArray(datos?.dias)
    ? [...new Set(datos.dias.map(Number).filter((dia: number) => Number.isInteger(dia) && dia >= 0 && dia <= 6))] as number[]
    : [];
  const horaInicio = texto(datos?.horaInicio) || "08:00";
  const horaFin = texto(datos?.horaFin) || "18:00";
  if (!esHora(horaInicio) || !esHora(horaFin) || aMinutos(horaInicio) >= aMinutos(horaFin)) {
    throw errorConEstado("El horario de atención del profesional no es válido.", 400);
  }
  return { dias, horaInicio, horaFin };
}

export class EmpresaService {
  /* ------------------------------------------------------------------
     EMPRESAS
  ------------------------------------------------------------------ */
  static async crearParaDueno(duenoId: string, datos: any) {
    const nombre = texto(datos?.nombre);
    if (!nombre) throw errorConEstado("El nombre de la empresa es obligatorio.", 400);
    const email = texto(datos?.email).toLowerCase();
    if (email && !esEmail(email)) throw errorConEstado("El correo de la empresa no es válido.", 400);

    return Empresa.create({
      dueno: duenoId,
      nombre,
      tipoNegocio: tipoNegocioValido(datos?.tipoNegocio),
      descripcion: texto(datos?.descripcion),
      telefono: texto(datos?.telefono),
      email,
      direccion: texto(datos?.direccion),
      categorias: limpiarCategorias(datos?.categorias),
      horarioEmpresa: datos?.horarioEmpresa
        ? validarHorarioEmpresa(datos.horarioEmpresa)
        : HORARIO_EMPRESA_EJEMPLO,
    });
  }

  static async crearEmpresa(duenoId: string, datos: any) {
    return this.crearParaDueno(duenoId, datos);
  }

  static async actualizarEmpresa(duenoId: string, empresaId: string, datos: any) {
    const empresa = await this.empresaDelDueno(duenoId, empresaId);
    if (datos?.nombre !== undefined) {
      const nombre = texto(datos.nombre);
      if (!nombre) throw errorConEstado("El nombre de la empresa es obligatorio.", 400);
      empresa.nombre = nombre;
    }
    if (datos?.email !== undefined) {
      const email = texto(datos.email).toLowerCase();
      if (email && !esEmail(email)) throw errorConEstado("El correo de la empresa no es válido.", 400);
      empresa.email = email;
    }
    if (datos?.tipoNegocio !== undefined) empresa.tipoNegocio = tipoNegocioValido(datos.tipoNegocio);
    for (const campo of ["descripcion", "telefono", "direccion"] as const) {
      if (datos?.[campo] !== undefined) empresa[campo] = texto(datos[campo]);
    }
    if (datos?.categorias !== undefined) empresa.categorias = limpiarCategorias(datos.categorias);
    if (datos?.horarioEmpresa !== undefined) {
      empresa.horarioEmpresa = validarHorarioEmpresa(datos.horarioEmpresa);
    }
    await empresa.save();
    return empresa;
  }

  static async eliminarEmpresa(duenoId: string, empresaId: string) {
    const empresa = await this.empresaDelDueno(duenoId, empresaId);
    empresa.activo = false;
    await empresa.save();
    await Servicio.updateMany({ empresa: empresa._id }, { $set: { activo: false } });
    return { ok: true };
  }

  static async actualizarHorarioEmpresa(duenoId: string, empresaId: string, datos: unknown) {
    const horarioEmpresa = validarHorarioEmpresa(datos);
    const empresa = await Empresa.findOneAndUpdate(
      { _id: empresaId, dueno: duenoId, activo: true },
      { $set: { horarioEmpresa } },
      { new: true, runValidators: true }
    );
    if (!empresa) throw errorConEstado("No se encontró esta empresa en tu cuenta.", 404);
    return empresa;
  }

  static async obtenerPanel(duenoId: string) {
    const empresas = await Empresa.find({ dueno: duenoId, activo: true }).sort({ createdAt: 1 }).lean();
    const paneles = await Promise.all(empresas.map(async (empresa) => {
      const membresias = await EmpresaProfesional.find({
        empresa: empresa._id,
        estado: { $ne: "INACTIVA" },
      })
        .populate({
          path: "profesional",
          select: "nombreNegocio usuario activo enlacePersonalizado especialidad imagen telefono tipoNegocio",
          populate: { path: "usuario", select: "firstName lastName email telefono activo" },
        })
        .lean();
      const profesionalIds = membresias
        .map((membresia: any) => membresia.profesional?._id)
        .filter(Boolean);

      const [servicios, horarios] = await Promise.all([
        Servicio.find({ empresa: empresa._id })
          .populate({
            path: "profesional",
            select: "nombreNegocio usuario imagen",
            populate: { path: "usuario", select: "firstName lastName email activo" },
          })
          .lean(),
        Horario.find({ profesional: { $in: profesionalIds }, activo: true }).lean(),
      ]);

      const reservas = await Reserva.find({ servicio: { $in: servicios.map((s) => s._id) } })
        .populate("cliente", "firstName lastName email telefono")
        .populate("servicio", "nombre precio duracion")
        .populate({
          path: "profesional",
          select: "nombreNegocio usuario",
          populate: { path: "usuario", select: "firstName lastName" },
        })
        .sort({ fecha: -1, hora: -1 })
        .limit(300)
        .lean();

      return {
        empresa,
        profesionales: membresias
          .filter((membresia: any) => membresia.profesional)
          .map((membresia: any) => {
            const id = String(membresia.profesional._id);
            const propios = horarios.filter((horario) => String(horario.profesional) === id);
            return {
              ...membresia.profesional,
              membresia: membresia._id,
              estado: membresia.estado,
              cargo: membresia.cargo || "",
              horarios: propios.map(({ dia, horaInicio, horaFin }) => ({ dia, horaInicio, horaFin })),
              totalServicios: servicios.filter(
                (servicio: any) => servicio.activo && String(servicio.profesional?._id) === id
              ).length,
            };
          }),
        servicios,
        reservas,
      };
    }));
    return { empresas: paneles };
  }

  /* ------------------------------------------------------------------
     PROFESIONALES (alta directa, sin invitación por correo)
  ------------------------------------------------------------------ */
  static async crearProfesional(duenoId: string, empresaId: string, datos: any) {
    const empresa = await this.empresaDelDueno(duenoId, empresaId);

    const nombre = texto(datos?.nombre);
    const cargo = texto(datos?.cargo);
    const especialidad = texto(datos?.especialidad);
    const telefono = texto(datos?.telefono);
    const email = texto(datos?.email).toLowerCase();
    const password = typeof datos?.password === "string" ? datos.password : "";
    if (!nombre) throw errorConEstado("El nombre del profesional es obligatorio.", 400);
    if (!email) throw errorConEstado("El correo es obligatorio para que el profesional pueda iniciar sesión.", 400);
    if (!esEmail(email)) throw errorConEstado("El correo del profesional no es válido.", 400);
    if (!password) throw errorConEstado("Define una contraseña para que el profesional pueda iniciar sesión.", 400);
    validarPassword(password);
    const disponibilidad = validarDisponibilidad(datos);
    const servicios = validarServicios(datos?.servicios);

    if (await Usuario.exists({ $or: [{ email }, { username: email }] })) {
      throw errorConEstado("Ya existe un profesional con el mismo usuario y contraseña.", 409);
    }

    const sufijo = randomBytes(4).toString("hex");
    const [firstName, ...resto] = nombre.split(/\s+/);

    const usuario = await Usuario.create({
      username: email,
      email,
      password: await bcrypt.hash(password, 12),
      firstName,
      lastName: resto.join(" "),
      telefono,
      rol: ROLES.PRO,
      activo: true,
    });

    let profesional: any = null;
    try {
      profesional = await Profesional.create({
        usuario: usuario._id,
        tipoNegocio: empresa.tipoNegocio,
        nombreNegocio: nombre,
        especialidad: especialidad || cargo,
        descripcion: texto(datos?.descripcion),
        telefono,
        direccion: empresa.direccion,
        enlacePersonalizado: `${crearSlug(nombre) || "profesional"}-${sufijo}`,
        activo: datos?.disponible !== false,
      });

      await EmpresaProfesional.create({
        empresa: empresa._id,
        profesional: profesional._id,
        estado: "ACTIVA",
        cargo,
      });

      if (disponibilidad.dias.length) {
        await Horario.insertMany(disponibilidad.dias.map((dia) => ({
          profesional: profesional._id,
          dia,
          horaInicio: disponibilidad.horaInicio,
          horaFin: disponibilidad.horaFin,
          activo: true,
        })));
      }

      if (servicios.length) {
        await Servicio.insertMany(servicios.map((servicio) => ({
          ...servicio,
          profesional: profesional._id,
          empresa: empresa._id,
          activo: true,
        })));
      }
    } catch (error) {
      if (profesional) {
        await Promise.all([
          EmpresaProfesional.deleteMany({ profesional: profesional._id }),
          Horario.deleteMany({ profesional: profesional._id }),
          Servicio.deleteMany({ profesional: profesional._id }),
          Profesional.deleteOne({ _id: profesional._id }),
        ]);
      }
      await Usuario.deleteOne({ _id: usuario._id });
      throw error;
    }

    return {
      id: profesional._id,
      nombre,
      email,
      puedeIniciarSesion: true,
      estado: "ACTIVA",
    };
  }

  static async actualizarProfesional(duenoId: string, empresaId: string, profesionalId: string, datos: any) {
    const { empresa, membresia, profesional } = await this.membresiaDelDueno(duenoId, empresaId, profesionalId);

    if (datos?.nombre !== undefined) {
      const nombre = texto(datos.nombre);
      if (!nombre) throw errorConEstado("El nombre del profesional es obligatorio.", 400);
      const [firstName, ...resto] = nombre.split(/\s+/);
      profesional.nombreNegocio = nombre;
      await Usuario.updateOne({ _id: profesional.usuario }, { $set: { firstName, lastName: resto.join(" ") } });
    }
    if (datos?.especialidad !== undefined) profesional.especialidad = texto(datos.especialidad);
    if (datos?.telefono !== undefined) {
      profesional.telefono = texto(datos.telefono);
      await Usuario.updateOne({ _id: profesional.usuario }, { $set: { telefono: profesional.telefono } });
    }
    if (datos?.descripcion !== undefined) profesional.descripcion = texto(datos.descripcion);
    if (datos?.disponible !== undefined) profesional.activo = Boolean(datos.disponible);
    await profesional.save();

    if (datos?.cargo !== undefined) {
      membresia.cargo = texto(datos.cargo);
      await membresia.save();
    }

    if (datos?.dias !== undefined) {
      const disponibilidad = validarDisponibilidad(datos);
      await Horario.deleteMany({ profesional: profesional._id });
      if (disponibilidad.dias.length) {
        await Horario.insertMany(disponibilidad.dias.map((dia) => ({
          profesional: profesional._id,
          dia,
          horaInicio: disponibilidad.horaInicio,
          horaFin: disponibilidad.horaFin,
          activo: true,
        })));
      }
    }

    return { id: profesional._id, empresa: empresa._id, ok: true };
  }

  static async quitarProfesional(duenoId: string, empresaId: string, profesionalId: string) {
    const { empresa, membresia } = await this.membresiaDelDueno(duenoId, empresaId, profesionalId);
    membresia.estado = "INACTIVA";
    await membresia.save();
    await Servicio.updateMany(
      { empresa: empresa._id, profesional: profesionalId },
      { $set: { activo: false } }
    );
    return { ok: true };
  }

  /* ------------------------------------------------------------------
     UTILIDADES
  ------------------------------------------------------------------ */
  static async empresaDelDueno(duenoId: string, empresaId: string) {
    if (!Types.ObjectId.isValid(empresaId)) throw errorConEstado("Empresa no válida.", 400);
    const empresa = await Empresa.findOne({ _id: empresaId, dueno: duenoId, activo: true });
    if (!empresa) throw errorConEstado("No se encontró esta empresa en tu cuenta.", 404);
    return empresa;
  }

  static async membresiaDelDueno(duenoId: string, empresaId: string, profesionalId: string) {
    const empresa = await this.empresaDelDueno(duenoId, empresaId);
    if (!Types.ObjectId.isValid(profesionalId)) throw errorConEstado("Profesional no válido.", 400);
    const membresia = await EmpresaProfesional.findOne({
      empresa: empresa._id,
      profesional: profesionalId,
      estado: { $ne: "INACTIVA" },
    });
    const profesional = membresia ? await Profesional.findById(profesionalId) : null;
    if (!membresia || !profesional) {
      throw errorConEstado("Este profesional no pertenece a la empresa.", 404);
    }
    return { empresa, membresia, profesional };
  }

  static async esMiembroActivo(duenoId: string, empresaId: string, profesionalId: string) {
    const empresa = await this.empresaDelDueno(duenoId, empresaId);
    return Boolean(await EmpresaProfesional.exists({
      empresa: empresa._id,
      profesional: profesionalId,
      estado: "ACTIVA",
    }));
  }
}
