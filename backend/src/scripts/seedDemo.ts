/**
 * Carga datos de demostración en MongoDB (base "servigo"):
 *   - 5 dueños, cada uno con su empresa
 *   - 10 profesionales (2 por empresa) con cuenta para iniciar sesión, horario y foto de iniciales
 *   - 30 servicios (3 por profesional)
 *   - 3 clientes
 *
 * Usa la misma lógica de la app (AuthService / EmpresaService), así que los datos quedan
 * exactamente igual que si se crearan desde la pantalla.
 * Es idempotente: si una cuenta ya existe, la salta y no duplica nada.
 *
 *   npm run seed:demo           (desde backend o desde la raíz)
 */
import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import mongoose from "mongoose";
import { connectDatabase } from "../config/database";
import { AuthService } from "../services/auth.service";
import { EmpresaService } from "../services/empresa.service";
import { Usuario } from "../models/Usuario";
import { Empresa } from "../models/Empresa";
import { Profesional } from "../models/Profesional";

const PASSWORD = process.env.SERVIGO_DEMO_PASSWORD || "ServiGo2026";

type ServicioDemo = [nombre: string, descripcion: string, precio: number, duracion: number];
interface ProDemo {
  email: string;
  nombre: string;
  cargo: string;
  especialidad: string;
  telefono: string;
  descripcion: string;
  dias: number[];
  horaInicio: string;
  horaFin: string;
  calificacion: number;
  resenas: number;
  servicios: ServicioDemo[];
}
interface EmpresaDemo {
  dueno: { email: string; nombre: string; telefono: string };
  empresa: {
    nombre: string;
    tipoNegocio: string;
    descripcion: string;
    telefono: string;
    email: string;
    direccion: string;
    categorias: string[];
    dias: number[];
    horaInicio: string;
    horaFin: string;
  };
  profesionales: ProDemo[];
}

const LV = [1, 2, 3, 4, 5];
const LS = [1, 2, 3, 4, 5, 6];
const TODOS = [0, 1, 2, 3, 4, 5, 6];

const DATOS: EmpresaDemo[] = [
  {
    dueno: { email: "dueno.barberia@servigo.test", nombre: "Carlos Méndez", telefono: "3001000001" },
    empresa: {
      nombre: "Barbería Estilo Urbano",
      tipoNegocio: "BARBERIA",
      descripcion: "Cortes modernos, barba y cuidado masculino en un ambiente urbano.",
      telefono: "3011000001",
      email: "contacto@estilourbano.co",
      direccion: "Calle 85 #15-20, Bogotá",
      categorias: ["Corte de cabello", "Barba", "Afeitado", "Tintura"],
      dias: LS, horaInicio: "08:00", horaFin: "20:00",
    },
    profesionales: [
      {
        email: "andres.ruiz@servigo.test", nombre: "Andrés Ruiz", cargo: "Barbero", especialidad: "Degradados y cortes modernos",
        telefono: "3021000001", descripcion: "8 años de experiencia en degradados, diseños y cortes de tendencia.",
        dias: LS, horaInicio: "08:00", horaFin: "18:00", calificacion: 4.9, resenas: 128,
        servicios: [
          ["Corte moderno", "Corte con máquina y tijera según tu estilo.", 30000, 40],
          ["Degradado (fade)", "Degradado bajo, medio o alto con acabado a navaja.", 35000, 45],
          ["Diseño en cabello", "Líneas y figuras personalizadas.", 15000, 20],
        ],
      },
      {
        email: "felipe.castro@servigo.test", nombre: "Felipe Castro", cargo: "Barbero", especialidad: "Barba y afeitado clásico",
        telefono: "3021000002", descripcion: "Especialista en perfilado de barba y afeitado con toalla caliente.",
        dias: [2, 3, 4, 5, 6], horaInicio: "10:00", horaFin: "20:00", calificacion: 4.8, resenas: 96,
        servicios: [
          ["Arreglo de barba", "Perfilado y definición de barba con navaja.", 20000, 30],
          ["Afeitado con toalla caliente", "Afeitado tradicional relajante.", 28000, 40],
          ["Corte + barba", "Corte de cabello y arreglo de barba completo.", 45000, 60],
        ],
      },
    ],
  },
  {
    dueno: { email: "duena.spa@servigo.test", nombre: "Laura Gómez", telefono: "3001000002" },
    empresa: {
      nombre: "Spa Armonía",
      tipoNegocio: "SPA",
      descripcion: "Masajes, tratamientos faciales y bienestar para cuerpo y mente.",
      telefono: "3011000002",
      email: "reservas@spaarmonia.co",
      direccion: "Carrera 43A #7-50, Medellín",
      categorias: ["Masajes", "Faciales", "Manicure", "Pedicure"],
      dias: TODOS, horaInicio: "09:00", horaFin: "21:00",
    },
    profesionales: [
      {
        email: "daniela.rojas@servigo.test", nombre: "Daniela Rojas", cargo: "Masajista", especialidad: "Masajes terapéuticos",
        telefono: "3021000003", descripcion: "Fisioterapeuta enfocada en masajes descontracturantes y relajantes.",
        dias: LS, horaInicio: "09:00", horaFin: "19:00", calificacion: 4.9, resenas: 154,
        servicios: [
          ["Masaje relajante", "Masaje de cuerpo completo con aceites esenciales.", 90000, 60],
          ["Masaje descontracturante", "Trabajo profundo en espalda, cuello y hombros.", 110000, 60],
          ["Piedras calientes", "Masaje con piedras volcánicas para relajación profunda.", 130000, 75],
        ],
      },
      {
        email: "valentina.ortiz@servigo.test", nombre: "Valentina Ortiz", cargo: "Esteticista", especialidad: "Cuidado facial y uñas",
        telefono: "3021000004", descripcion: "Cosmetóloga con experiencia en limpiezas faciales y manicure spa.",
        dias: [0, 2, 3, 4, 5, 6], horaInicio: "10:00", horaFin: "20:00", calificacion: 4.7, resenas: 87,
        servicios: [
          ["Limpieza facial profunda", "Extracción, exfoliación y mascarilla hidratante.", 85000, 75],
          ["Manicure spa", "Manicure con exfoliación e hidratación.", 40000, 45],
          ["Pedicure spa", "Pedicure completo con masaje de pies.", 50000, 60],
        ],
      },
    ],
  },
  {
    dueno: { email: "dueno.gimnasio@servigo.test", nombre: "Jorge Herrera", telefono: "3001000003" },
    empresa: {
      nombre: "PowerFit Gym",
      tipoNegocio: "GIMNASIO",
      descripcion: "Entrenamiento personalizado, yoga y acondicionamiento físico.",
      telefono: "3011000003",
      email: "hola@powerfit.co",
      direccion: "Avenida 6N #23-45, Cali",
      categorias: ["Entrenamiento personal", "Yoga", "Funcional", "Valoración física"],
      dias: TODOS, horaInicio: "06:00", horaFin: "22:00",
    },
    profesionales: [
      {
        email: "sebastian.mora@servigo.test", nombre: "Sebastián Mora", cargo: "Entrenador", especialidad: "Fuerza e hipertrofia",
        telefono: "3021000005", descripcion: "Entrenador certificado en fuerza, pérdida de grasa y rendimiento.",
        dias: LS, horaInicio: "06:00", horaFin: "14:00", calificacion: 4.8, resenas: 73,
        servicios: [
          ["Entrenamiento personal", "Sesión 1 a 1 con rutina personalizada.", 60000, 60],
          ["Valoración física", "Medidas, composición corporal y plan de entrenamiento.", 45000, 45],
          ["Entrenamiento funcional", "Circuito de alta intensidad con acompañamiento.", 50000, 60],
        ],
      },
      {
        email: "camila.vega@servigo.test", nombre: "Camila Vega", cargo: "Entrenador", especialidad: "Yoga y movilidad",
        telefono: "3021000006", descripcion: "Instructora de yoga vinyasa y hatha, movilidad y respiración.",
        dias: [1, 3, 5, 6, 0], horaInicio: "14:00", horaFin: "21:00", calificacion: 5.0, resenas: 62,
        servicios: [
          ["Clase de yoga personalizada", "Sesión privada adaptada a tu nivel.", 55000, 60],
          ["Movilidad y estiramiento", "Rutina para mejorar flexibilidad y postura.", 40000, 45],
          ["Meditación guiada", "Respiración y meditación para reducir el estrés.", 30000, 30],
        ],
      },
    ],
  },
  {
    dueno: { email: "duena.veterinaria@servigo.test", nombre: "Ana Torres", telefono: "3001000004" },
    empresa: {
      nombre: "VetSalud Mascotas",
      tipoNegocio: "MASCOTAS",
      descripcion: "Cuidamos a quienes más amas: consultas, vacunas y peluquería canina y felina.",
      telefono: "3011000004",
      email: "citas@vetsalud.co",
      direccion: "Calle 72 #50-30, Barranquilla",
      categorias: ["Consulta veterinaria", "Vacunación", "Peluquería", "Desparasitación"],
      dias: LS, horaInicio: "08:00", horaFin: "18:00",
    },
    profesionales: [
      {
        email: "laura.gomez.vet@servigo.test", nombre: "Dra. Laura Gómez", cargo: "Veterinario", especialidad: "Medicina preventiva",
        telefono: "3021000007", descripcion: "Especialista en medicina preventiva y cuidado de mascotas.",
        dias: LV, horaInicio: "08:00", horaFin: "17:00", calificacion: 4.9, resenas: 120,
        servicios: [
          ["Consulta veterinaria", "Revisión general del estado de salud de tu mascota.", 60000, 30],
          ["Vacunación", "Aplicación de vacunas según el plan de tu mascota.", 45000, 20],
          ["Desparasitación", "Desparasitación interna y externa.", 35000, 20],
        ],
      },
      {
        email: "carlos.perez.vet@servigo.test", nombre: "Dr. Carlos Pérez", cargo: "Veterinario", especialidad: "Cirugía y peluquería",
        telefono: "3021000008", descripcion: "Médico veterinario con experiencia en cirugía menor y estética animal.",
        dias: LS, horaInicio: "09:00", horaFin: "18:00", calificacion: 4.8, resenas: 98,
        servicios: [
          ["Baño y peluquería", "Baño, corte de pelo, uñas y limpieza de oídos.", 55000, 60],
          ["Control postoperatorio", "Revisión y curación después de cirugía.", 40000, 30],
          ["Limpieza dental", "Profilaxis dental para perros y gatos.", 120000, 60],
        ],
      },
    ],
  },
  {
    dueno: { email: "dueno.clinica@servigo.test", nombre: "Ricardo Sánchez", telefono: "3001000005" },
    empresa: {
      nombre: "Clínica Sonrisa & Salud",
      tipoNegocio: "SALUD",
      descripcion: "Odontología general, estética dental y fisioterapia.",
      telefono: "3011000005",
      email: "agenda@clinicasonrisa.co",
      direccion: "Carrera 27 #36-14, Bucaramanga",
      categorias: ["Odontología", "Fisioterapia", "Ortodoncia", "Rehabilitación"],
      dias: LS, horaInicio: "07:00", horaFin: "19:00",
    },
    profesionales: [
      {
        email: "paula.diaz@servigo.test", nombre: "Dra. Paula Díaz", cargo: "Odontólogo", especialidad: "Odontología estética",
        telefono: "3021000009", descripcion: "Odontóloga con énfasis en estética dental y diseño de sonrisa.",
        dias: LV, horaInicio: "07:00", horaFin: "15:00", calificacion: 4.9, resenas: 141,
        servicios: [
          ["Limpieza dental", "Profilaxis y eliminación de placa bacteriana.", 80000, 45],
          ["Blanqueamiento dental", "Blanqueamiento en consultorio con luz LED.", 350000, 90],
          ["Valoración odontológica", "Revisión completa y plan de tratamiento.", 50000, 30],
        ],
      },
      {
        email: "mateo.gil@servigo.test", nombre: "Dr. Mateo Gil", cargo: "Fisioterapeuta", especialidad: "Rehabilitación deportiva",
        telefono: "3021000010", descripcion: "Fisioterapeuta deportivo: lesiones, dolor muscular y recuperación.",
        dias: LS, horaInicio: "11:00", horaFin: "19:00", calificacion: 4.7, resenas: 66,
        servicios: [
          ["Sesión de fisioterapia", "Terapia manual y ejercicios de rehabilitación.", 70000, 60],
          ["Terapia para dolor de espalda", "Tratamiento enfocado en zona lumbar y cervical.", 75000, 60],
          ["Recuperación deportiva", "Liberación miofascial y estiramientos post-entreno.", 65000, 45],
        ],
      },
    ],
  },
];

const CLIENTES = [
  { email: "cliente.demo1@servigo.test", nombre: "Juan Pérez García", telefono: "3101000001" },
  { email: "cliente.demo2@servigo.test", nombre: "María López", telefono: "3101000002" },
  { email: "cliente.demo3@servigo.test", nombre: "Carlos Ramírez", telefono: "3101000003" },
];

const horarioEmpresa = (dias: number[], horaInicio: string, horaFin: string) => ({
  abierto24Horas: false,
  dias: [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, abierto: dias.includes(dia), horaInicio, horaFin })),
});

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("No ejecutes los datos demo en producción.");
  await connectDatabase();

  const resumen = { duenos: 0, empresas: 0, profesionales: 0, servicios: 0, clientes: 0, saltados: 0 };

  for (const item of DATOS) {
    let dueno = await Usuario.findOne({ email: item.dueno.email });
    if (!dueno) {
      await AuthService.registrar({
        username: item.dueno.email,
        email: item.dueno.email,
        password: PASSWORD,
        nombre: item.dueno.nombre,
        telefono: item.dueno.telefono,
        rol: "dueno",
        empresa: {
          ...item.empresa,
          horarioEmpresa: horarioEmpresa(item.empresa.dias, item.empresa.horaInicio, item.empresa.horaFin),
        },
      });
      dueno = await Usuario.findOne({ email: item.dueno.email });
      resumen.duenos++;
      resumen.empresas++;
      console.log(`+ Dueño ${item.dueno.nombre} con empresa "${item.empresa.nombre}"`);
    } else {
      resumen.saltados++;
    }

    const empresa = await Empresa.findOne({ dueno: dueno!._id, nombre: item.empresa.nombre, activo: true });
    if (!empresa) {
      console.warn(`! No se encontró la empresa "${item.empresa.nombre}" del dueño ${item.dueno.email}; se omiten sus profesionales.`);
      continue;
    }

    for (const pro of item.profesionales) {
      if (await Usuario.exists({ email: pro.email })) {
        resumen.saltados++;
        continue;
      }
      const creado = await EmpresaService.crearProfesional(String(dueno!._id), String(empresa._id), {
        nombre: pro.nombre,
        cargo: pro.cargo,
        especialidad: pro.especialidad,
        telefono: pro.telefono,
        descripcion: pro.descripcion,
        email: pro.email,
        password: PASSWORD,
        dias: pro.dias,
        horaInicio: pro.horaInicio,
        horaFin: pro.horaFin,
        disponible: true,
        servicios: pro.servicios.map(([nombre, descripcion, precio, duracion]) => ({ nombre, descripcion, precio, duracion })),
      });
      // Calificación de muestra (solo se usa en cuentas @servigo.test y mientras no haya reseñas reales).
      await Profesional.updateOne(
        { _id: creado.id },
        { $set: { calificacionDemo: pro.calificacion, totalCalificacionesDemo: pro.resenas } }
      );
      resumen.profesionales++;
      resumen.servicios += pro.servicios.length;
      console.log(`  + Profesional ${pro.nombre} (${pro.servicios.length} servicios)`);
    }
  }

  for (const cliente of CLIENTES) {
    if (await Usuario.exists({ email: cliente.email })) {
      resumen.saltados++;
      continue;
    }
    await AuthService.registrar({
      username: cliente.email,
      email: cliente.email,
      password: PASSWORD,
      nombre: cliente.nombre,
      telefono: cliente.telefono,
      rol: "cliente",
    });
    resumen.clientes++;
    console.log(`+ Cliente ${cliente.nombre}`);
  }

  console.log("\nResumen de lo creado ahora:", resumen);
  console.log(`Contraseña de todas las cuentas demo: la definida en SERVIGO_DEMO_PASSWORD (por defecto la indicada en Docs/CUENTAS_DEMO.md).`);
}

main()
  .catch((error) => {
    console.error("Error cargando datos demo:", error?.message || error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
