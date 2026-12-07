import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Eye,
  Info,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  Star,
  Store,
  Trash2,
  Upload,
  User,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import API from '../../services/api';
import BrandMark from '../../components/BrandMark';
import NotificationBell from '../../components/NotificationBell';
import { crearHorarioEmpresaEjemplo, DIAS_SEMANA, resumirHorarioEmpresa } from '../../utils/horarioEmpresa';
import './DashboardDueno.css';

/* ==========================================================
   CATÁLOGOS
========================================================== */

const TIPOS_NEGOCIO = [
  ['BARBERIA', 'Barbería'],
  ['SPA', 'Spa y belleza'],
  ['GIMNASIO', 'Gimnasio'],
  ['FOTOGRAFIA', 'Fotografía'],
  ['RESTAURANTE', 'Restaurante'],
  ['EDUCACION', 'Educación'],
  ['MASCOTAS', 'Mascotas / Veterinaria'],
  ['SALUD', 'Salud'],
  ['AUTOMOTRIZ', 'Automotriz'],
  ['OTRO', 'Otros']
];
const nombreTipo = (tipo) => TIPOS_NEGOCIO.find(([value]) => value === tipo)?.[1] || 'Otros';

const SUGERENCIAS_SERVICIOS = {
  BARBERIA: ['Corte de cabello', 'Corte y barba', 'Perfilado de barba', 'Afeitado tradicional'],
  SPA: ['Masajes', 'Manicure', 'Pedicure', 'Limpieza facial', 'Depilación'],
  GIMNASIO: ['Entrenamiento personal', 'Yoga', 'Spinning', 'Valoración física'],
  FOTOGRAFIA: ['Sesión de retrato', 'Fotografía de eventos', 'Fotografía de producto'],
  RESTAURANTE: ['Reserva de mesa', 'Evento privado', 'Catering'],
  EDUCACION: ['Clase particular', 'Tutoría', 'Asesoría académica'],
  MASCOTAS: ['Consulta veterinaria', 'Vacunación', 'Baño y peluquería', 'Desparasitación'],
  SALUD: ['Consulta general', 'Fisioterapia', 'Odontología', 'Nutrición'],
  AUTOMOTRIZ: ['Cambio de aceite', 'Lavado', 'Revisión general', 'Alineación'],
  OTRO: ['Asesoría', 'Consulta', 'Mantenimiento']
};

const CARGOS = [
  'Barbero', 'Estilista', 'Manicurista', 'Masajista', 'Esteticista', 'Entrenador',
  'Fotógrafo', 'Médico', 'Veterinario', 'Odontólogo', 'Fisioterapeuta', 'Profesor',
  'Mecánico', 'Chef', 'Asesor', 'Otro'
];

const HORARIOS_EMPRESA = [
  { id: 'lv-8-18', label: 'Lunes a viernes · 8:00 AM – 6:00 PM', dias: [1, 2, 3, 4, 5], inicio: '08:00', fin: '18:00' },
  { id: 'ls-8-20', label: 'Lunes a sábado · 8:00 AM – 8:00 PM', dias: [1, 2, 3, 4, 5, 6], inicio: '08:00', fin: '20:00' },
  { id: 'todos-8-22', label: 'Todos los días · 8:00 AM – 10:00 PM', dias: [0, 1, 2, 3, 4, 5, 6], inicio: '08:00', fin: '22:00' },
  { id: '24h', label: 'Abierto 24 horas', veinticuatro: true }
];

const RANGOS_PRO = [
  { id: '08:00-12:00', label: '8:00 AM – 12:00 PM' },
  { id: '08:00-18:00', label: '8:00 AM – 6:00 PM' },
  { id: '08:00-20:00', label: '8:00 AM – 8:00 PM' },
  { id: '14:00-22:00', label: '2:00 PM – 10:00 PM' },
  { id: 'custom', label: 'Personalizado' }
];

const DIAS_CHIPS = [
  [1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']
];

const ESTADOS = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
  COMPLETADA: 'Completada',
  REPROGRAMADA: 'Reprogramada',
  RECHAZADA: 'Rechazada'
};

const emptyCompany = {
  nombre: '', descripcion: '', tipoNegocio: '', telefono: '', email: '',
  categorias: [], direccion: '', horario: ''
};
const emptyPro = {
  nombre: '', cargo: '', especialidad: '', email: '', password: '', telefono: '',
  dias: [1, 2, 3, 4, 5], rango: '08:00-18:00', horaInicio: '08:00', horaFin: '18:00',
  disponible: true, servicios: []
};
const emptyService = { profesional: '', nombre: '', descripcion: '', precio: '', duracion: '30' };

/* ==========================================================
   UTILIDADES
========================================================== */

const imagenUrl = (ruta) => {
  if (!ruta) return '';
  return ruta.startsWith('/uploads/') ? new URL(ruta, API.defaults.baseURL).toString() : ruta;
};
const nombreDe = (pro) =>
  [pro?.usuario?.firstName, pro?.usuario?.lastName].filter(Boolean).join(' ') || pro?.nombreNegocio || 'Profesional';
const iniciales = (texto) =>
  String(texto || '').trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || 'S';
const errorDe = (error, fallback) => error.response?.data?.error || error.message || fallback;
const formatoHora = (hora) => {
  const [h, m] = String(hora || '00:00').split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const precioCOP = (valor) => `$${Number(valor || 0).toLocaleString('es-CO')}`;

const horarioDesdePreset = (preset) => {
  const opcion = HORARIOS_EMPRESA.find((item) => item.id === preset);
  if (!opcion) return null;
  if (opcion.veinticuatro) {
    return { abierto24Horas: true, dias: DIAS_SEMANA.map((_, dia) => ({ dia, abierto: true, horaInicio: '00:00', horaFin: '23:59' })) };
  }
  return {
    abierto24Horas: false,
    dias: DIAS_SEMANA.map((_, dia) => ({
      dia,
      abierto: opcion.dias.includes(dia),
      horaInicio: opcion.inicio,
      horaFin: opcion.fin
    }))
  };
};

const resumenDias = (dias) => {
  const orden = DIAS_CHIPS.filter(([dia]) => dias.includes(dia)).map(([, label]) => label);
  return orden.length ? orden.join(', ') : 'Sin días asignados';
};

async function subirImagen(url, file) {
  const datos = new FormData();
  datos.append('imagen', file);
  await API.post(url, datos, { headers: { 'Content-Type': 'multipart/form-data' } });
}

/* ==========================================================
   COMPONENTES PEQUEÑOS
========================================================== */

function Stepper({ steps, current }) {
  return (
    <ol className="owner-stepper">
      {steps.map((label, index) => {
        const estado = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li key={label} className={`owner-step is-${estado}`}>
            <span className="owner-step__dot">{estado === 'done' ? <Check size={14} /> : index + 1}</span>
            <span className="owner-step__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Stars({ value = 0, size = 16 }) {
  return (
    <span className="owner-stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} fill={value >= star ? '#f5b301' : 'none'} color={value >= star ? '#f5b301' : '#d6d3e0'} />
      ))}
    </span>
  );
}

function Field({ label, required, children, hint }) {
  return (
    <label className="owner-field">
      <span className="owner-field__label">{label}{required && <em> *</em>}</span>
      {children}
      {hint && <small className="owner-field__hint">{hint}</small>}
    </label>
  );
}

function IconInput({ icon: Icon, ...props }) {
  return (
    <span className="owner-icon-input">
      <Icon size={17} />
      <input {...props} />
    </span>
  );
}

function Dropzone({ preview, onFile, text, round }) {
  return (
    <label className={`owner-dropzone${round ? ' owner-dropzone--round' : ''}`}>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      {preview ? <img src={preview} alt="" /> : <Upload size={26} />}
      <span>{text}</span>
      <small>PNG, JPG o WebP (máx. 5MB)</small>
    </label>
  );
}

/* ==========================================================
   DASHBOARD DEL DUEÑO
========================================================== */

export default function DashboardDueno() {
  const { user, logout } = useAuth();
  const [panel, setPanel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [view, setView] = useState('resumen');
  const [menuOpen, setMenuOpen] = useState(false);

  // Empresa (crear / editar)
  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [companyStep, setCompanyStep] = useState(0);
  const [editingCompany, setEditingCompany] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState('');

  // Profesional (crear / editar)
  const [proForm, setProForm] = useState(emptyPro);
  const [proStep, setProStep] = useState(0);
  const [editingPro, setEditingPro] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  // Servicios y horario de empresa
  const [service, setService] = useState(emptyService);
  const [editingService, setEditingService] = useState('');
  const [horarioEmpresa, setHorarioEmpresa] = useState(crearHorarioEmpresaEjemplo);

  const aplicarPanel = useCallback((data, preferredId) => {
    setPanel(data);
    setCompanyId((actual) => {
      const ids = data.empresas.map((item) => String(item.empresa._id));
      const elegido = [preferredId, actual].find((id) => id && ids.includes(String(id))) || ids[0] || '';
      const empresa = data.empresas.find((item) => String(item.empresa._id) === String(elegido));
      setHorarioEmpresa(empresa?.empresa.horarioEmpresa || crearHorarioEmpresaEjemplo());
      return elegido;
    });
    return data;
  }, []);

  const loadPanel = useCallback(async (preferredId) => {
    const { data } = await API.get('/empresa/panel/');
    return aplicarPanel(data, preferredId);
  }, [aplicarPanel]);

  useEffect(() => {
    let activo = true;
    API.get('/empresa/panel/')
      .then(({ data }) => {
        if (!activo) return;
        aplicarPanel(data);
        if (!data.empresas.length) setView('sin-empresa');
      })
      .catch((requestError) => { if (activo) setError(errorDe(requestError, 'No se pudo cargar tu empresa.')); })
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, [aplicarPanel]);

  const empresas = useMemo(() => panel?.empresas || [], [panel]);
  const actual = empresas.find((item) => String(item.empresa._id) === String(companyId));
  const profesionales = useMemo(() => actual?.profesionales || [], [actual]);
  const servicios = actual?.servicios || [];
  const reservas = actual?.reservas || [];
  const nombreDueno = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Dueño';

  const flash = (texto) => {
    setMessage(texto);
    setError('');
    window.setTimeout(() => setMessage((m) => (m === texto ? '' : m)), 4500);
  };

  const ir = (destino) => {
    setView(destino);
    setError('');
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ---------------- EMPRESA ---------------- */

  const abrirCrearEmpresa = () => {
    setEditingCompany('');
    setCompanyForm(emptyCompany);
    setCompanyStep(0);
    setLogoFile(null);
    setLogoPreview('');
    ir('empresa-form');
  };

  const abrirEditarEmpresa = () => {
    if (!actual) return;
    const e = actual.empresa;
    setEditingCompany(e._id);
    setCompanyForm({
      nombre: e.nombre || '', descripcion: e.descripcion || '', tipoNegocio: e.tipoNegocio || 'OTRO',
      telefono: e.telefono || '', email: e.email || '', categorias: e.categorias || [],
      direccion: e.direccion || '', horario: 'actual'
    });
    setCompanyStep(0);
    setLogoFile(null);
    setLogoPreview(imagenUrl(e.imagen));
    ir('empresa-form');
  };

  const validarPasoEmpresa = (paso) => {
    const f = companyForm;
    if (paso === 0) {
      if (!f.nombre.trim() || !f.descripcion.trim() || !f.tipoNegocio || !f.telefono.trim() || !f.email.trim()) {
        return 'Completa los campos obligatorios de datos básicos.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return 'Escribe un correo electrónico válido.';
    }
    if (paso === 1 && f.categorias.length === 0) return 'Agrega al menos un servicio o categoría que ofreces.';
    if (paso === 2 && (!f.direccion.trim() || !f.horario)) return 'Indica la ubicación y el horario de atención.';
    return '';
  };

  const siguienteEmpresa = async () => {
    const problema = validarPasoEmpresa(companyStep);
    if (problema) { setError(problema); return; }
    setError('');
    if (companyStep < 2) { setCompanyStep(companyStep + 1); return; }

    setBusy(true);
    try {
      const payload = {
        nombre: companyForm.nombre,
        descripcion: companyForm.descripcion,
        tipoNegocio: companyForm.tipoNegocio,
        telefono: companyForm.telefono,
        email: companyForm.email,
        categorias: companyForm.categorias,
        direccion: companyForm.direccion
      };
      const horario = horarioDesdePreset(companyForm.horario);
      if (horario) payload.horarioEmpresa = horario;

      const { data } = editingCompany
        ? await API.patch(`/empresa/${editingCompany}/`, payload)
        : await API.post('/empresa/', payload);
      if (logoFile) {
        try {
          await subirImagen(`/empresa/${data._id}/imagen/`, logoFile);
        } catch (uploadError) {
          setError(`La empresa se guardó, pero el logo no: ${errorDe(uploadError, 'error al subir la imagen')}`);
        }
      }
      await loadPanel(data._id);
      flash(editingCompany ? 'Empresa actualizada.' : `¡${data.nombre} fue creada! Ahora agrega a tus profesionales.`);
      ir('resumen');
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo guardar la empresa.'));
    } finally {
      setBusy(false);
    }
  };

  const agregarCategoria = (valor) => {
    const limpio = String(valor || '').trim();
    if (!limpio) return;
    setCompanyForm((f) => (f.categorias.some((c) => c.toLowerCase() === limpio.toLowerCase())
      ? f
      : { ...f, categorias: [...f.categorias, limpio] }));
    setNuevaCategoria('');
  };

  /* ---------------- PROFESIONALES ---------------- */

  const abrirCrearProfesional = () => {
    setEditingPro(null);
    setProForm({ ...emptyPro, servicios: [] });
    setProStep(0);
    setPhotoFile(null);
    setPhotoPreview('');
    ir('profesional-form');
  };

  const abrirEditarProfesional = (pro) => {
    const dias = [...new Set((pro.horarios || []).map((h) => h.dia))];
    const primero = pro.horarios?.[0];
    const rango = primero ? `${primero.horaInicio}-${primero.horaFin}` : '08:00-18:00';
    setEditingPro(pro);
    setProForm({
      ...emptyPro,
      nombre: nombreDe(pro),
      cargo: pro.cargo || '',
      especialidad: pro.especialidad || '',
      email: pro.usuario?.email?.endsWith('@servigo.local') ? '' : pro.usuario?.email || '',
      telefono: pro.telefono || pro.usuario?.telefono || '',
      dias,
      rango: RANGOS_PRO.some((r) => r.id === rango) ? rango : 'custom',
      horaInicio: primero?.horaInicio || '08:00',
      horaFin: primero?.horaFin || '18:00',
      disponible: pro.activo !== false,
      servicios: []
    });
    setProStep(0);
    setPhotoFile(null);
    setPhotoPreview(imagenUrl(pro.imagen));
    ir('profesional-form');
  };

  const horasPro = () => (proForm.rango === 'custom'
    ? { horaInicio: proForm.horaInicio, horaFin: proForm.horaFin }
    : { horaInicio: proForm.rango.split('-')[0], horaFin: proForm.rango.split('-')[1] });

  const validarPasoPro = (paso) => {
    const f = proForm;
    if (paso === 0) {
      if (!f.nombre.trim() || !f.cargo || !f.especialidad.trim() || !f.telefono.trim()) {
        return 'Completa nombre, cargo, especialidad y teléfono.';
      }
      if (!editingPro && !f.email.trim()) return 'El correo es obligatorio para que el profesional pueda iniciar sesión.';
      if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return 'El correo no es válido.';
      if (!editingPro && f.password.length < 8) {
        return 'La contraseña de acceso debe tener al menos 8 caracteres, con mayúscula, minúscula y número.';
      }
      if (f.dias.length === 0) return 'Selecciona al menos un día disponible.';
      const { horaInicio, horaFin } = horasPro();
      if (!horaInicio || !horaFin || horaInicio >= horaFin) return 'El horario de atención no es válido.';
    }
    if (paso === 1) {
      const invalido = f.servicios.find((s) => !s.nombre.trim() || s.precio === '' || Number(s.precio) < 0 || !(Number(s.duracion) >= 1));
      if (invalido) return 'Cada servicio necesita nombre, precio y duración.';
    }
    return '';
  };

  const siguienteProfesional = async () => {
    const problema = validarPasoPro(proStep);
    if (problema) { setError(problema); return; }
    setError('');
    if (proStep < 2) { setProStep(proStep + 1); return; }

    setBusy(true);
    try {
      const { horaInicio, horaFin } = horasPro();
      const base = {
        nombre: proForm.nombre,
        cargo: proForm.cargo,
        especialidad: proForm.especialidad,
        telefono: proForm.telefono,
        dias: proForm.dias,
        horaInicio,
        horaFin,
        disponible: proForm.disponible
      };
      const serviciosPayload = proForm.servicios.map((s) => ({
        nombre: s.nombre, descripcion: s.descripcion || '', precio: Number(s.precio), duracion: Number(s.duracion)
      }));

      let proId;
      if (editingPro) {
        proId = editingPro._id;
        await API.patch(`/empresa/${companyId}/profesionales/${proId}/`, base);
        for (const s of serviciosPayload) {
          await API.post('/servicios/', { ...s, profesional: proId, empresa: companyId });
        }
      } else {
        const { data } = await API.post(`/empresa/${companyId}/profesionales/`, {
          ...base,
          email: proForm.email,
          password: proForm.email ? proForm.password : '',
          servicios: serviciosPayload
        });
        proId = data.id;
      }
      if (photoFile) {
        try {
          await subirImagen(`/empresa/${companyId}/profesionales/${proId}/imagen/`, photoFile);
        } catch (uploadError) {
          setError(`El profesional se guardó, pero la foto no: ${errorDe(uploadError, 'error al subir la imagen')}`);
        }
      }
      await loadPanel(companyId);
      flash(editingPro ? 'Profesional actualizado.' : `${proForm.nombre} ya forma parte de tu equipo y puede recibir reservas.`);
      ir('profesionales');
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo guardar el profesional.'));
    } finally {
      setBusy(false);
    }
  };

  const toggleDisponible = async (pro) => {
    setBusy(true);
    try {
      await API.patch(`/empresa/${companyId}/profesionales/${pro._id}/`, { disponible: !(pro.activo !== false) });
      await loadPanel(companyId);
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo cambiar la disponibilidad.'));
    } finally {
      setBusy(false);
    }
  };

  const quitarProfesional = async (pro) => {
    if (!window.confirm(`¿Quitar a ${nombreDe(pro)} de ${actual?.empresa.nombre}? Sus servicios en esta empresa se desactivarán.`)) return;
    setBusy(true);
    try {
      await API.delete(`/empresa/${companyId}/profesionales/${pro._id}/`);
      await loadPanel(companyId);
      flash('Profesional retirado de la empresa.');
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo quitar el profesional.'));
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- SERVICIOS ---------------- */

  const saveService = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...service, empresa: companyId, precio: Number(service.precio), duracion: Number(service.duracion) };
      if (editingService) {
        delete payload.profesional;
        delete payload.empresa;
        await API.patch(`/servicios/${editingService}/`, payload);
      } else {
        await API.post('/servicios/', payload);
      }
      setEditingService('');
      setService({ ...emptyService, profesional: service.profesional });
      await loadPanel(companyId);
      flash('Servicio guardado.');
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo guardar el servicio.'));
    } finally {
      setBusy(false);
    }
  };

  const toggleService = async (item) => {
    setBusy(true);
    try {
      await API.patch(`/servicios/${item._id}/`, { activo: !item.activo });
      await loadPanel(companyId);
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo cambiar el estado del servicio.'));
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- HORARIO EMPRESA ---------------- */

  const saveCompanyHours = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await API.patch(`/empresa/${companyId}/horario/`, { horarioEmpresa });
      await loadPanel(companyId);
      flash('Horario de atención actualizado.');
    } catch (requestError) {
      setError(errorDe(requestError, 'No se pudo guardar el horario.'));
    } finally {
      setBusy(false);
    }
  };

  const cambiarDiaEmpresa = (dia, cambios) => setHorarioEmpresa((h) => ({
    ...h,
    dias: h.dias.map((item) => (item.dia === dia ? { ...item, ...cambios } : item))
  }));

  /* ==========================================================
     RENDER
  ========================================================== */

  if (loading) {
    return <div className="owner-loading"><BrandMark size={44} /><p>Cargando tu empresa…</p></div>;
  }

  const navItems = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'servicios', label: 'Servicios', icon: LayoutGrid, count: servicios.filter((s) => s.activo).length },
    { id: 'profesionales', label: 'Profesionales', icon: Users, count: profesionales.length, match: ['profesional-form'] },
    { id: 'horarios', label: 'Horarios', icon: Clock3 },
    { id: 'reservas', label: 'Reservas', icon: CalendarCheck, count: reservas.filter((r) => r.estado === 'PENDIENTE').length }
  ];

  return (
    <div className="owner-shell">
      {/* ================= MENÚ LATERAL ================= */}
      <aside className={`owner-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="owner-brand">
          <BrandMark size={38} />
          <strong>Servi<span>Go</span></strong>
          <button type="button" className="owner-sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú"><X size={18} /></button>
        </div>

        <nav className="owner-nav" aria-label="Panel del dueño">
          <button type="button" className={`owner-nav__item${view === 'resumen' ? ' is-active' : ''}`} onClick={() => ir(actual ? 'resumen' : 'sin-empresa')}>
            <LayoutDashboard size={19} /><span>Inicio</span>
          </button>

          <div className="owner-nav__group">
            <span className="owner-nav__group-title"><Store size={19} /> Mi Empresa <ChevronDown size={15} /></span>
            {navItems.slice(1).map((item) => {
              const Icon = item.icon;
              const activo = view === item.id || item.match?.includes(view);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!actual}
                  className={`owner-nav__item owner-nav__item--sub${activo ? ' is-active' : ''}`}
                  onClick={() => ir(item.id)}
                >
                  <Icon size={17} /><span>{item.label}</span>
                  {item.count > 0 && <b className="owner-nav__count">{item.count}</b>}
                </button>
              );
            })}
          </div>

          <button type="button" className={`owner-nav__item${view === 'empresa-form' && !editingCompany ? ' is-active' : ''}`} onClick={abrirCrearEmpresa}>
            <Plus size={19} /><span>Crear empresa</span>
          </button>
        </nav>

        <div className="owner-help">
          <Info size={20} />
          <div>
            <strong>¿Necesitas ayuda?</strong>
            <span>Crea tu empresa, agrega profesionales y servicios: tus clientes ya podrán reservar.</span>
          </div>
        </div>

        <button type="button" className="owner-logout" onClick={logout}><LogOut size={17} /> Cerrar sesión</button>
      </aside>
      {menuOpen && <div className="owner-backdrop" onClick={() => setMenuOpen(false)} />}

      {/* ================= CONTENIDO ================= */}
      <div className="owner-main">
        <header className="owner-topbar">
          <button type="button" className="owner-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Abrir menú"><LayoutGrid size={20} /></button>
          {empresas.length > 0 && (
            <label className="owner-company-select">
              <Store size={16} />
              <select
                value={companyId}
                onChange={(event) => {
                  const id = event.target.value;
                  setCompanyId(id);
                  const e = empresas.find((item) => String(item.empresa._id) === id);
                  setHorarioEmpresa(e?.empresa.horarioEmpresa || crearHorarioEmpresaEjemplo());
                  setService(emptyService);
                  setEditingService('');
                  if (['empresa-form', 'profesional-form', 'sin-empresa'].includes(view)) ir('resumen');
                }}
              >
                {empresas.map((item) => <option key={item.empresa._id} value={item.empresa._id}>{item.empresa.nombre}</option>)}
              </select>
            </label>
          )}
          <div className="owner-topbar__right">
            <NotificationBell userId={user?.id} />
            <div className="owner-user">
              <span className="owner-avatar">{iniciales(nombreDueno)}</span>
              <span className="owner-user__name">{nombreDueno}<small>Dueño de empresa</small></span>
            </div>
          </div>
        </header>

        <main className="owner-content">
          {error && <p className="owner-alert" role="alert"><X size={16} /> {error}</p>}
          {message && <p className="owner-success" role="status"><Check size={16} /> {message}</p>}

          {/* ============ SIN EMPRESA ============ */}
          {view === 'sin-empresa' && (
            <section className="owner-empty-hero">
              <span className="owner-empty-hero__icon"><Store size={42} /></span>
              <h1>Registra tu primera empresa</h1>
              <p>Crea tu negocio en ServiGo, agrega a tus profesionales y empieza a recibir reservas.</p>
              <button type="button" className="owner-btn owner-btn--primary" onClick={abrirCrearEmpresa}><Plus size={17} /> Crear empresa</button>
            </section>
          )}

          {/* ============ RESUMEN ============ */}
          {view === 'resumen' && actual && (
            <section className="owner-section">
              <div className="owner-welcome">
                <div>
                  <span className="owner-kicker">PANEL DE TU EMPRESA</span>
                  <h1>¡Hola, {nombreDueno.split(' ')[0]}!</h1>
                  <p>Administra {actual.empresa.nombre}: tu equipo, tus servicios y las reservas de tus clientes.</p>
                  <div className="owner-welcome__actions">
                    <button type="button" className="owner-btn owner-btn--light" onClick={abrirCrearProfesional}><UserPlus size={17} /> Agregar profesional</button>
                    <button type="button" className="owner-btn owner-btn--ghost" onClick={() => ir('servicios')}><Plus size={17} /> Nuevo servicio</button>
                  </div>
                </div>
                <div className="owner-welcome__logo">
                  {actual.empresa.imagen ? <img src={imagenUrl(actual.empresa.imagen)} alt="" /> : <Store size={46} />}
                </div>
              </div>

              <div className="owner-stats">
                <article className="owner-stat"><span className="owner-stat__icon is-purple"><Users size={20} /></span><small>Profesionales</small><strong>{profesionales.length}</strong><em>{profesionales.filter((p) => p.activo !== false).length} disponibles</em></article>
                <article className="owner-stat"><span className="owner-stat__icon is-blue"><LayoutGrid size={20} /></span><small>Servicios activos</small><strong>{servicios.filter((s) => s.activo).length}</strong><em>Visibles para tus clientes</em></article>
                <article className="owner-stat"><span className="owner-stat__icon is-amber"><CalendarDays size={20} /></span><small>Reservas pendientes</small><strong>{reservas.filter((r) => r.estado === 'PENDIENTE').length}</strong><em>Por confirmar</em></article>
                <article className="owner-stat"><span className="owner-stat__icon is-green"><CalendarCheck size={20} /></span><small>Reservas totales</small><strong>{reservas.length}</strong><em>Historial de la empresa</em></article>
              </div>

              <div className="owner-grid-2">
                <article className="owner-card">
                  <div className="owner-card__head">
                    <span className="owner-card__icon"><Store size={20} /></span>
                    <div><h2>{actual.empresa.nombre}</h2><p>{nombreTipo(actual.empresa.tipoNegocio)}</p></div>
                    <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" onClick={abrirEditarEmpresa}><Pencil size={14} /> Editar</button>
                  </div>
                  <p className="owner-muted">{actual.empresa.descripcion || 'Sin descripción.'}</p>
                  <ul className="owner-info-list">
                    <li><MapPin size={16} /> {actual.empresa.direccion || 'Sin dirección'}</li>
                    <li><Phone size={16} /> {actual.empresa.telefono || 'Sin teléfono'}</li>
                    <li><Mail size={16} /> {actual.empresa.email || 'Sin correo'}</li>
                    <li><Clock3 size={16} /> {resumirHorarioEmpresa(actual.empresa.horarioEmpresa)}</li>
                  </ul>
                  {actual.empresa.categorias?.length > 0 && (
                    <div className="owner-chips">{actual.empresa.categorias.map((c) => <span key={c} className="owner-chip">{c}</span>)}</div>
                  )}
                </article>

                <article className="owner-card">
                  <div className="owner-card__head">
                    <span className="owner-card__icon"><Users size={20} /></span>
                    <div><h2>Tu equipo</h2><p>Profesionales que reciben reservas</p></div>
                    <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" onClick={() => ir('profesionales')}>Ver todos</button>
                  </div>
                  {profesionales.length === 0 ? (
                    <div className="owner-empty">
                      <p>Aún no tienes profesionales.</p>
                      <button type="button" className="owner-btn owner-btn--primary owner-btn--sm" onClick={abrirCrearProfesional}><UserPlus size={15} /> Agregar profesional</button>
                    </div>
                  ) : (
                    <ul className="owner-mini-list">
                      {profesionales.slice(0, 5).map((pro) => (
                        <li key={pro._id}>
                          {pro.imagen ? <img src={imagenUrl(pro.imagen)} alt="" /> : <span className="owner-avatar owner-avatar--sm">{iniciales(nombreDe(pro))}</span>}
                          <div><strong>{nombreDe(pro)}</strong><small>{pro.cargo || pro.especialidad || 'Profesional'}</small></div>
                          <span className={`owner-badge ${pro.activo !== false ? 'is-green' : 'is-gray'}`}>{pro.activo !== false ? 'Disponible' : 'No disponible'}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </div>
            </section>
          )}

          {/* ============ CREAR / EDITAR EMPRESA ============ */}
          {view === 'empresa-form' && (
            <section className="owner-section">
              <div className="owner-page-head">
                <button type="button" className="owner-back" onClick={() => ir(actual ? 'resumen' : 'sin-empresa')} aria-label="Volver"><ArrowLeft size={22} /></button>
                <div>
                  <h1>{editingCompany ? 'Editar Empresa' : 'Crear Empresa'}</h1>
                  <p>{editingCompany ? 'Actualiza la información de tu negocio' : 'Registra tu negocio en ServiGo y empieza a recibir reservas'}</p>
                </div>
              </div>

              <Stepper steps={['Datos Básicos', 'Categorías y Servicios', 'Información Adicional']} current={companyStep} />

              <div className="owner-wizard">
                <div className="owner-wizard__form">
                  {companyStep === 0 && (
                    <article className="owner-card">
                      <div className="owner-card__head">
                        <span className="owner-card__icon"><Store size={20} /></span>
                        <div><h2>Datos Básicos</h2><p>Información general de tu empresa</p></div>
                      </div>
                      <div className="owner-form-grid">
                        <Field label="Nombre de la empresa" required>
                          <input value={companyForm.nombre} placeholder="Ej. Barbería El Estilo" onChange={(e) => setCompanyForm({ ...companyForm, nombre: e.target.value })} />
                        </Field>
                        <Field label="Descripción" required>
                          <textarea rows="3" value={companyForm.descripcion} placeholder="Cuéntanos sobre tu empresa..." onChange={(e) => setCompanyForm({ ...companyForm, descripcion: e.target.value })} />
                        </Field>
                        <Field label="Categoría principal" required>
                          <span className="owner-icon-input">
                            <LayoutGrid size={17} />
                            <select value={companyForm.tipoNegocio} onChange={(e) => setCompanyForm({ ...companyForm, tipoNegocio: e.target.value })}>
                              <option value="">Selecciona una categoría</option>
                              {TIPOS_NEGOCIO.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                          </span>
                        </Field>
                        <Field label="Logo de la empresa">
                          <Dropzone
                            preview={logoPreview}
                            text="Arrastra tu logo aquí o haz clic para seleccionar"
                            onFile={(file) => { setLogoFile(file); setLogoPreview(URL.createObjectURL(file)); }}
                          />
                        </Field>
                        <Field label="Teléfono de contacto" required>
                          <IconInput icon={Phone} type="tel" value={companyForm.telefono} placeholder="+57 300 123 4567" onChange={(e) => setCompanyForm({ ...companyForm, telefono: e.target.value })} />
                        </Field>
                        <Field label="Correo electrónico" required>
                          <IconInput icon={Mail} type="email" value={companyForm.email} placeholder="empresa@ejemplo.com" onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })} />
                        </Field>
                      </div>
                    </article>
                  )}

                  {companyStep === 1 && (
                    <article className="owner-card">
                      <div className="owner-card__head">
                        <span className="owner-card__icon"><CalendarCheck size={20} /></span>
                        <div><h2>Categorías y Servicios</h2><p>Selecciona los servicios que ofreces</p></div>
                      </div>
                      <div className="owner-tag-input">
                        <input
                          value={nuevaCategoria}
                          placeholder="Escribe un servicio y presiona Enter"
                          onChange={(e) => setNuevaCategoria(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarCategoria(nuevaCategoria); } }}
                        />
                        <button type="button" className="owner-chip owner-chip--add" onClick={() => agregarCategoria(nuevaCategoria)}><Plus size={14} /> Agregar Servicio</button>
                      </div>
                      <div className="owner-chips">
                        {companyForm.categorias.map((c) => (
                          <span key={c} className="owner-chip is-selected">
                            {c}
                            <button type="button" aria-label={`Quitar ${c}`} onClick={() => setCompanyForm({ ...companyForm, categorias: companyForm.categorias.filter((x) => x !== c) })}><X size={13} /></button>
                          </span>
                        ))}
                        {companyForm.categorias.length === 0 && <span className="owner-muted">Aún no agregas servicios.</span>}
                      </div>
                      <p className="owner-subtitle">Sugerencias para {nombreTipo(companyForm.tipoNegocio)}</p>
                      <div className="owner-chips">
                        {(SUGERENCIAS_SERVICIOS[companyForm.tipoNegocio] || SUGERENCIAS_SERVICIOS.OTRO)
                          .filter((s) => !companyForm.categorias.includes(s))
                          .map((s) => <button type="button" key={s} className="owner-chip" onClick={() => agregarCategoria(s)}><Plus size={13} /> {s}</button>)}
                      </div>
                    </article>
                  )}

                  {companyStep === 2 && (
                    <article className="owner-card">
                      <div className="owner-card__head">
                        <span className="owner-card__icon"><Info size={20} /></span>
                        <div><h2>Información Adicional</h2><p>Datos extra para tus clientes</p></div>
                      </div>
                      <div className="owner-form-grid">
                        <Field label="Ubicación" required>
                          <IconInput icon={MapPin} value={companyForm.direccion} placeholder="Dirección de tu empresa" onChange={(e) => setCompanyForm({ ...companyForm, direccion: e.target.value })} />
                        </Field>
                        <Field label="Horario de atención" required hint="Podrás ajustarlo día por día en la sección Horarios.">
                          <span className="owner-icon-input">
                            <Clock3 size={17} />
                            <select value={companyForm.horario} onChange={(e) => setCompanyForm({ ...companyForm, horario: e.target.value })}>
                              <option value="">Selecciona un horario</option>
                              {editingCompany && <option value="actual">Mantener horario actual</option>}
                              {HORARIOS_EMPRESA.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                            </select>
                          </span>
                        </Field>
                      </div>
                    </article>
                  )}
                </div>

                {/* VISTA PREVIA */}
                <aside className="owner-preview">
                  <h3><Eye size={18} /> Vista Previa</h3>
                  <div className="owner-preview__card">
                    <div className="owner-preview__logo">
                      {logoPreview ? <img src={logoPreview} alt="" /> : <Store size={44} />}
                    </div>
                    <h4>{companyForm.nombre || 'Tu Empresa'}</h4>
                    <div className="owner-preview__rating"><Stars value={0} /> <span>Nueva en ServiGo</span></div>
                    <p>{companyForm.descripcion || 'Descripción de tu empresa...'}</p>
                    {companyForm.tipoNegocio && <span className="owner-chip is-selected">{nombreTipo(companyForm.tipoNegocio)}</span>}
                    <div className="owner-preview__actions">
                      <span><Phone size={18} />Llamar</span>
                      <span><CalendarDays size={18} />Reservar</span>
                      <span><MapPin size={18} />Ubicación</span>
                    </div>
                  </div>
                </aside>
              </div>

              <footer className="owner-wizard__footer">
                <button type="button" className="owner-btn owner-btn--outline" onClick={() => (companyStep ? setCompanyStep(companyStep - 1) : ir(actual ? 'resumen' : 'sin-empresa'))}>
                  {companyStep ? <><ArrowLeft size={17} /> Anterior</> : 'Cancelar'}
                </button>
                <button type="button" className="owner-btn owner-btn--primary" disabled={busy} onClick={siguienteEmpresa}>
                  {companyStep < 2 ? <>Siguiente <ArrowRight size={17} /></> : busy ? 'Guardando…' : <><Save size={17} /> {editingCompany ? 'Guardar cambios' : 'Crear empresa'}</>}
                </button>
              </footer>
            </section>
          )}

          {/* ============ PROFESIONALES ============ */}
          {view === 'profesionales' && actual && (
            <section className="owner-section">
              <div className="owner-page-head owner-page-head--row">
                <div>
                  <h1>Profesionales</h1>
                  <p>Gestiona el equipo de {actual.empresa.nombre}</p>
                </div>
                <button type="button" className="owner-btn owner-btn--primary" onClick={abrirCrearProfesional}><UserPlus size={17} /> Agregar profesional</button>
              </div>

              {profesionales.length === 0 ? (
                <div className="owner-card owner-empty">
                  <Users size={36} />
                  <p>Aún no has agregado profesionales. Agrégalos directamente: quedarán disponibles para reservas al instante.</p>
                  <button type="button" className="owner-btn owner-btn--primary" onClick={abrirCrearProfesional}><UserPlus size={17} /> Agregar profesional</button>
                </div>
              ) : (
                <div className="owner-pro-grid">
                  {profesionales.map((pro) => {
                    const disponible = pro.activo !== false;
                    const dias = [...new Set((pro.horarios || []).map((h) => h.dia))];
                    const h = pro.horarios?.[0];
                    return (
                      <article key={pro._id} className="owner-pro-card">
                        <div className="owner-pro-card__photo">
                          {pro.imagen ? <img src={imagenUrl(pro.imagen)} alt="" /> : <span className="owner-avatar owner-avatar--xl">{iniciales(nombreDe(pro))}</span>}
                          {disponible && <BadgeCheck className="owner-pro-card__check" size={24} />}
                        </div>
                        <span className={`owner-badge ${disponible ? 'is-green' : 'is-gray'}`}>{disponible ? 'Disponible' : 'No disponible'}</span>
                        <h3>{nombreDe(pro)}</h3>
                        <p>{pro.cargo || 'Profesional'}{pro.especialidad ? ` · ${pro.especialidad}` : ''}</p>
                        <ul className="owner-info-list owner-info-list--sm">
                          <li><CalendarDays size={14} /> {resumenDias(dias)}</li>
                          <li><Clock3 size={14} /> {h ? `${formatoHora(h.horaInicio)} – ${formatoHora(h.horaFin)}` : 'Sin horario'}</li>
                          <li><LayoutGrid size={14} /> {pro.totalServicios || 0} servicios activos</li>
                          {!String(pro.usuario?.email || '').endsWith('@servigo.local') && <li><Mail size={14} /> {pro.usuario?.email}</li>}
                        </ul>
                        <div className="owner-pro-card__actions">
                          <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" onClick={() => abrirEditarProfesional(pro)}><Pencil size={14} /> Editar</button>
                          <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" disabled={busy} onClick={() => toggleDisponible(pro)}>{disponible ? 'Pausar' : 'Activar'}</button>
                          <button type="button" className="owner-btn owner-btn--danger owner-btn--sm" disabled={busy} onClick={() => quitarProfesional(pro)} aria-label="Quitar profesional"><Trash2 size={14} /></button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ============ AGREGAR / EDITAR PROFESIONAL ============ */}
          {view === 'profesional-form' && actual && (
            <section className="owner-section">
              <div className="owner-page-head">
                <button type="button" className="owner-back" onClick={() => ir('profesionales')} aria-label="Volver"><ArrowLeft size={22} /></button>
                <div>
                  <h1>{editingPro ? 'Editar Profesional' : 'Agregar Profesional'}</h1>
                  <p>{editingPro ? 'Actualiza los datos del profesional' : 'Registra un nuevo profesional en tu empresa'}</p>
                </div>
              </div>

              <Stepper steps={['Información Personal', 'Servicios y Disponibilidad', 'Confirmar']} current={proStep} />

              <div className="owner-wizard">
                <div className="owner-wizard__form">
                  {proStep === 0 && (
                    <>
                      <article className="owner-card">
                        <div className="owner-card__head">
                          <span className="owner-card__icon"><User size={20} /></span>
                          <div><h2>Información Personal</h2><p>Datos básicos del profesional</p></div>
                        </div>
                        <div className="owner-form-grid">
                          <Field label="Nombre completo" required>
                            <input value={proForm.nombre} placeholder="Ej. Laura García" onChange={(e) => setProForm({ ...proForm, nombre: e.target.value })} />
                          </Field>
                          <Field label="Cargo o rol" required>
                            <span className="owner-icon-input">
                              <BriefcaseBusiness size={17} />
                              <select value={proForm.cargo} onChange={(e) => setProForm({ ...proForm, cargo: e.target.value })}>
                                <option value="">Selecciona un cargo</option>
                                {CARGOS.map((c) => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </span>
                          </Field>
                          <Field label="Especialidad / Área" required>
                            <span className="owner-icon-input">
                              <Star size={17} />
                              <input
                                list="owner-especialidades"
                                value={proForm.especialidad}
                                placeholder="Selecciona o escribe una especialidad"
                                onChange={(e) => setProForm({ ...proForm, especialidad: e.target.value })}
                              />
                              <datalist id="owner-especialidades">
                                {[...(actual.empresa.categorias || []), ...(SUGERENCIAS_SERVICIOS[actual.empresa.tipoNegocio] || [])].map((s) => <option key={s} value={s} />)}
                              </datalist>
                            </span>
                          </Field>
                          <Field label="Correo electrónico" required={!editingPro} hint={editingPro ? 'El correo de acceso no se puede cambiar aquí.' : 'El profesional usará este correo para iniciar sesión.'}>
                            <IconInput icon={Mail} type="email" value={proForm.email} disabled={Boolean(editingPro)} required={!editingPro} placeholder="ejemplo@correo.com" onChange={(e) => setProForm({ ...proForm, email: e.target.value })} />
                          </Field>
                          <Field label="Teléfono de contacto" required>
                            <IconInput icon={Phone} type="tel" value={proForm.telefono} placeholder="+57 300 123 4567" onChange={(e) => setProForm({ ...proForm, telefono: e.target.value })} />
                          </Field>
                          {!editingPro && proForm.email ? (
                            <Field label="Contraseña de acceso" required hint="Mínimo 8 caracteres con mayúscula, minúscula y número.">
                              <input type="password" autoComplete="new-password" value={proForm.password} required onChange={(e) => setProForm({ ...proForm, password: e.target.value })} />
                            </Field>
                          ) : <span />}
                          <Field label="Foto de perfil">
                            <div className="owner-photo-row">
                              <span className="owner-photo-row__avatar">
                                {photoPreview ? <img src={photoPreview} alt="" /> : <User size={34} />}
                              </span>
                              <Dropzone
                                text="Arrastra una imagen aquí o haz clic para subirla"
                                onFile={(file) => { setPhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); }}
                              />
                            </div>
                          </Field>
                        </div>
                      </article>

                      <article className="owner-card">
                        <div className="owner-card__head">
                          <span className="owner-card__icon"><CalendarDays size={20} /></span>
                          <div><h2>Horario y Disponibilidad</h2><p>Define cuándo estará disponible este profesional</p></div>
                        </div>
                        <div className="owner-form-grid">
                          <Field label="Días disponibles" required>
                            <div className="owner-chips">
                              {DIAS_CHIPS.map(([dia, label]) => {
                                const activo = proForm.dias.includes(dia);
                                return (
                                  <button
                                    key={dia}
                                    type="button"
                                    className={`owner-chip owner-chip--day${activo ? ' is-selected' : ''}`}
                                    onClick={() => setProForm({ ...proForm, dias: activo ? proForm.dias.filter((d) => d !== dia) : [...proForm.dias, dia] })}
                                  >
                                    {label} {activo && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </Field>
                          <Field label="Horarios de atención" required>
                            <span className="owner-icon-input">
                              <Clock3 size={17} />
                              <select value={proForm.rango} onChange={(e) => setProForm({ ...proForm, rango: e.target.value })}>
                                {RANGOS_PRO.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                              </select>
                            </span>
                            {proForm.rango === 'custom' && (
                              <span className="owner-time-row">
                                <input type="time" value={proForm.horaInicio} onChange={(e) => setProForm({ ...proForm, horaInicio: e.target.value })} />
                                <span>a</span>
                                <input type="time" value={proForm.horaFin} onChange={(e) => setProForm({ ...proForm, horaFin: e.target.value })} />
                              </span>
                            )}
                          </Field>
                        </div>
                      </article>
                    </>
                  )}

                  {proStep === 1 && (
                    <article className="owner-card">
                      <div className="owner-card__head">
                        <span className="owner-card__icon"><LayoutGrid size={20} /></span>
                        <div>
                          <h2>Servicios que ofrece</h2>
                          <p>{editingPro ? 'Agrega nuevos servicios (los existentes se gestionan en Servicios)' : 'Los clientes podrán reservar estos servicios con este profesional'}</p>
                        </div>
                      </div>
                      {editingPro && servicios.filter((s) => String(s.profesional?._id) === String(editingPro._id)).length > 0 && (
                        <div className="owner-chips">
                          {servicios.filter((s) => String(s.profesional?._id) === String(editingPro._id)).map((s) => (
                            <span key={s._id} className={`owner-chip ${s.activo ? 'is-selected' : ''}`}>{s.nombre} · {precioCOP(s.precio)}</span>
                          ))}
                        </div>
                      )}
                      <p className="owner-subtitle">Agregar rápido</p>
                      <div className="owner-chips">
                        {[...new Set([...(actual.empresa.categorias || []), ...(SUGERENCIAS_SERVICIOS[actual.empresa.tipoNegocio] || [])])]
                          .filter((n) => !proForm.servicios.some((s) => s.nombre === n))
                          .map((n) => (
                            <button key={n} type="button" className="owner-chip" onClick={() => setProForm({ ...proForm, servicios: [...proForm.servicios, { nombre: n, precio: '', duracion: '30', descripcion: '' }] })}>
                              <Plus size={13} /> {n}
                            </button>
                          ))}
                      </div>
                      <div className="owner-service-rows">
                        {proForm.servicios.map((s, index) => (
                          <div key={index} className="owner-service-row">
                            <Field label="Servicio" required>
                              <input value={s.nombre} onChange={(e) => setProForm({ ...proForm, servicios: proForm.servicios.map((x, i) => (i === index ? { ...x, nombre: e.target.value } : x)) })} />
                            </Field>
                            <Field label="Precio (COP)" required>
                              <input type="number" min="0" step="1000" value={s.precio} onChange={(e) => setProForm({ ...proForm, servicios: proForm.servicios.map((x, i) => (i === index ? { ...x, precio: e.target.value } : x)) })} />
                            </Field>
                            <Field label="Duración (min)" required>
                              <input type="number" min="5" step="5" value={s.duracion} onChange={(e) => setProForm({ ...proForm, servicios: proForm.servicios.map((x, i) => (i === index ? { ...x, duracion: e.target.value } : x)) })} />
                            </Field>
                            <button type="button" className="owner-btn owner-btn--danger owner-btn--sm" aria-label="Quitar servicio" onClick={() => setProForm({ ...proForm, servicios: proForm.servicios.filter((_, i) => i !== index) })}><Trash2 size={14} /></button>
                          </div>
                        ))}
                      </div>
                      <button type="button" className="owner-btn owner-btn--outline" onClick={() => setProForm({ ...proForm, servicios: [...proForm.servicios, { nombre: '', precio: '', duracion: '30', descripcion: '' }] })}>
                        <Plus size={16} /> Agregar otro servicio
                      </button>
                      {proForm.servicios.length === 0 && !editingPro && (
                        <p className="owner-note"><Info size={15} /> Puedes continuar sin servicios y asignarlos después, pero el profesional no aparecerá a los clientes hasta tener al menos uno.</p>
                      )}
                    </article>
                  )}

                  {proStep === 2 && (
                    <article className="owner-card">
                      <div className="owner-card__head">
                        <span className="owner-card__icon"><Check size={20} /></span>
                        <div><h2>Confirmar</h2><p>Revisa la información antes de guardar</p></div>
                      </div>
                      <dl className="owner-summary">
                        <div><dt>Nombre</dt><dd>{proForm.nombre}</dd></div>
                        <div><dt>Cargo</dt><dd>{proForm.cargo}</dd></div>
                        <div><dt>Especialidad</dt><dd>{proForm.especialidad}</dd></div>
                        <div><dt>Teléfono</dt><dd>{proForm.telefono}</dd></div>
                        <div><dt>Acceso</dt><dd>{proForm.email ? `Inicia sesión con ${proForm.email}` : editingPro ? 'Sin cambios' : 'Sin acceso propio (lo gestionas tú)'}</dd></div>
                        <div><dt>Días</dt><dd>{resumenDias(proForm.dias)}</dd></div>
                        <div><dt>Horario</dt><dd>{formatoHora(horasPro().horaInicio)} – {formatoHora(horasPro().horaFin)}</dd></div>
                        <div><dt>Servicios {editingPro ? 'nuevos' : ''}</dt><dd>{proForm.servicios.length ? proForm.servicios.map((s) => `${s.nombre} (${precioCOP(s.precio)}, ${s.duracion} min)`).join(' · ') : 'Ninguno'}</dd></div>
                        <div><dt>Estado</dt><dd>{proForm.disponible ? 'Disponible para reservas' : 'No disponible'}</dd></div>
                      </dl>
                    </article>
                  )}
                </div>

                {/* VISTA PREVIA PROFESIONAL */}
                <aside className="owner-preview">
                  <h3><Eye size={18} /> Vista Previa</h3>
                  <div className="owner-preview__card">
                    <div className="owner-preview__photo">
                      {photoPreview ? <img src={photoPreview} alt="" /> : <span className="owner-avatar owner-avatar--xl">{iniciales(proForm.nombre || 'Nuevo Profesional')}</span>}
                      <BadgeCheck className="owner-preview__verified" size={26} />
                    </div>
                    <h4>{proForm.nombre || 'Nombre del profesional'}</h4>
                    <p className="owner-preview__role">{proForm.cargo || 'Cargo o rol'}</p>
                    <div className="owner-preview__rating"><Stars value={0} /> <span>Nuevo</span></div>
                    <hr />
                    {proForm.especialidad && <span className="owner-chip is-selected"><BriefcaseBusiness size={13} /> {proForm.especialidad}</span>}
                    <strong className="owner-preview__company"><Store size={17} /> {actual.empresa.nombre}</strong>
                    <small>{actual.empresa.descripcion || 'Servicios de calidad a tu alcance'}</small>
                  </div>
                  <label className="owner-toggle-card">
                    <input type="checkbox" checked={proForm.disponible} onChange={(e) => setProForm({ ...proForm, disponible: e.target.checked })} />
                    <span className="owner-switch" aria-hidden="true" />
                    <span><strong>Disponible para reservas</strong><small>Activa o desactiva la disponibilidad de este profesional</small></span>
                  </label>
                </aside>
              </div>

              <footer className="owner-wizard__footer">
                <button type="button" className="owner-btn owner-btn--outline" onClick={() => (proStep ? setProStep(proStep - 1) : ir('profesionales'))}>
                  <ArrowLeft size={17} /> {proStep ? 'Anterior' : 'Cancelar'}
                </button>
                <button type="button" className="owner-btn owner-btn--primary" disabled={busy} onClick={siguienteProfesional}>
                  {proStep < 2 ? <>Siguiente <ArrowRight size={17} /></> : busy ? 'Guardando…' : <><Save size={17} /> {editingPro ? 'Guardar cambios' : 'Guardar profesional'}</>}
                </button>
              </footer>
            </section>
          )}

          {/* ============ SERVICIOS ============ */}
          {view === 'servicios' && actual && (
            <section className="owner-section">
              <div className="owner-page-head owner-page-head--row">
                <div><h1>Servicios</h1><p>Servicios que tus clientes pueden reservar en {actual.empresa.nombre}</p></div>
              </div>
              <div className="owner-grid-side">
                <form className="owner-card owner-form" onSubmit={saveService}>
                  <div className="owner-card__head">
                    <span className="owner-card__icon"><Plus size={20} /></span>
                    <div><h2>{editingService ? 'Editar servicio' : 'Nuevo servicio'}</h2><p>Asigna cada servicio a un profesional</p></div>
                  </div>
                  <Field label="Profesional responsable" required>
                    <select value={service.profesional} required disabled={Boolean(editingService)} onChange={(e) => setService({ ...service, profesional: e.target.value })}>
                      <option value="">Selecciona un profesional</option>
                      {profesionales.map((pro) => <option key={pro._id} value={pro._id}>{nombreDe(pro)}</option>)}
                    </select>
                  </Field>
                  <Field label="Nombre del servicio" required>
                    <input list="owner-servicios-sugeridos" value={service.nombre} required onChange={(e) => setService({ ...service, nombre: e.target.value })} />
                    <datalist id="owner-servicios-sugeridos">
                      {[...(actual.empresa.categorias || []), ...(SUGERENCIAS_SERVICIOS[actual.empresa.tipoNegocio] || [])].map((s) => <option key={s} value={s} />)}
                    </datalist>
                  </Field>
                  <Field label="Descripción">
                    <textarea rows="3" value={service.descripcion} onChange={(e) => setService({ ...service, descripcion: e.target.value })} />
                  </Field>
                  <div className="owner-form-row">
                    <Field label="Precio (COP)" required><input type="number" min="0" step="1000" value={service.precio} required onChange={(e) => setService({ ...service, precio: e.target.value })} /></Field>
                    <Field label="Duración (min)" required><input type="number" min="1" value={service.duracion} required onChange={(e) => setService({ ...service, duracion: e.target.value })} /></Field>
                  </div>
                  <button className="owner-btn owner-btn--primary" disabled={busy || (!editingService && profesionales.length === 0)}><Save size={16} /> {busy ? 'Guardando…' : 'Guardar servicio'}</button>
                  {editingService && <button type="button" className="owner-btn owner-btn--outline" onClick={() => { setEditingService(''); setService(emptyService); }}>Cancelar edición</button>}
                  {profesionales.length === 0 && <p className="owner-note"><Info size={15} /> Primero agrega un profesional.</p>}
                </form>

                <div className="owner-service-list">
                  {servicios.length === 0 ? <div className="owner-card owner-empty"><p>Todavía no hay servicios registrados.</p></div> : servicios.map((item) => (
                    <article key={item._id} className={`owner-card owner-service-card${item.activo ? '' : ' is-off'}`}>
                      <div className="owner-service-card__top">
                        <div>
                          <h3>{item.nombre}</h3>
                          <p><User size={13} /> {nombreDe(item.profesional)}</p>
                        </div>
                        <span className={`owner-badge ${item.activo ? 'is-green' : 'is-gray'}`}>{item.activo ? 'Activo' : 'Inactivo'}</span>
                      </div>
                      <p className="owner-muted">{item.descripcion || 'Sin descripción'}</p>
                      <strong className="owner-price">{precioCOP(item.precio)} COP · {item.duracion} min</strong>
                      <div className="owner-service-card__actions">
                        <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" onClick={() => { setEditingService(item._id); setService({ profesional: item.profesional?._id || '', nombre: item.nombre, descripcion: item.descripcion || '', precio: String(item.precio), duracion: String(item.duracion) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil size={14} /> Editar</button>
                        <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" disabled={busy} onClick={() => toggleService(item)}>{item.activo ? 'Desactivar' : 'Activar'}</button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ============ HORARIOS ============ */}
          {view === 'horarios' && actual && (
            <section className="owner-section">
              <div className="owner-page-head owner-page-head--row">
                <div><h1>Horarios</h1><p>{resumirHorarioEmpresa(actual.empresa.horarioEmpresa)}</p></div>
              </div>
              <div className="owner-grid-side">
                <form className="owner-card owner-form" onSubmit={saveCompanyHours}>
                  <div className="owner-card__head">
                    <span className="owner-card__icon"><Clock3 size={20} /></span>
                    <div><h2>Horario de la empresa</h2><p>Se combina con la disponibilidad de cada profesional</p></div>
                  </div>
                  <label className="owner-check">
                    <input type="checkbox" checked={horarioEmpresa.abierto24Horas} onChange={(e) => setHorarioEmpresa({ ...horarioEmpresa, abierto24Horas: e.target.checked })} />
                    Atendemos 24 horas, todos los días
                  </label>
                  {!horarioEmpresa.abierto24Horas && [...horarioEmpresa.dias].sort((a, b) => ((a.dia + 6) % 7) - ((b.dia + 6) % 7)).map((dia) => (
                    <div key={dia.dia} className="owner-hours-row">
                      <label className="owner-check">
                        <input type="checkbox" checked={dia.abierto} onChange={(e) => cambiarDiaEmpresa(dia.dia, { abierto: e.target.checked })} />
                        {DIAS_SEMANA[dia.dia]}
                      </label>
                      <input type="time" value={dia.horaInicio} disabled={!dia.abierto} onChange={(e) => cambiarDiaEmpresa(dia.dia, { horaInicio: e.target.value })} />
                      <span>a</span>
                      <input type="time" value={dia.horaFin} disabled={!dia.abierto} onChange={(e) => cambiarDiaEmpresa(dia.dia, { horaFin: e.target.value })} />
                    </div>
                  ))}
                  <button className="owner-btn owner-btn--primary" disabled={busy}><Save size={16} /> {busy ? 'Guardando…' : 'Guardar horario'}</button>
                </form>

                <article className="owner-card">
                  <div className="owner-card__head">
                    <span className="owner-card__icon"><Users size={20} /></span>
                    <div><h2>Horario de profesionales</h2><p>Edita cada profesional para cambiarlo</p></div>
                  </div>
                  {profesionales.length === 0 ? <p className="owner-muted">Sin profesionales.</p> : (
                    <ul className="owner-mini-list">
                      {profesionales.map((pro) => {
                        const h = pro.horarios?.[0];
                        return (
                          <li key={pro._id}>
                            {pro.imagen ? <img src={imagenUrl(pro.imagen)} alt="" /> : <span className="owner-avatar owner-avatar--sm">{iniciales(nombreDe(pro))}</span>}
                            <div>
                              <strong>{nombreDe(pro)}</strong>
                              <small>{resumenDias([...new Set((pro.horarios || []).map((x) => x.dia))])} · {h ? `${formatoHora(h.horaInicio)} – ${formatoHora(h.horaFin)}` : 'sin horario'}</small>
                            </div>
                            <button type="button" className="owner-btn owner-btn--outline owner-btn--sm" onClick={() => abrirEditarProfesional(pro)}><Pencil size={13} /></button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </article>
              </div>
            </section>
          )}

          {/* ============ RESERVAS ============ */}
          {view === 'reservas' && actual && (
            <section className="owner-section">
              <div className="owner-page-head owner-page-head--row">
                <div><h1>Reservas</h1><p>Citas agendadas por tus clientes en {actual.empresa.nombre}</p></div>
              </div>
              {reservas.length === 0 ? (
                <div className="owner-card owner-empty"><CalendarDays size={36} /><p>Aún no hay reservas. Cuando un cliente agende, aparecerá aquí.</p></div>
              ) : (
                <div className="owner-card owner-table-wrap">
                  <table className="owner-table">
                    <thead><tr><th>Fecha</th><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Profesional</th><th>Valor</th><th>Estado</th></tr></thead>
                    <tbody>
                      {reservas.map((r) => (
                        <tr key={r._id}>
                          <td>{r.fecha}</td>
                          <td>{formatoHora(r.hora)}</td>
                          <td>{[r.cliente?.firstName, r.cliente?.lastName].filter(Boolean).join(' ') || r.cliente?.email || 'Cliente'}</td>
                          <td>{r.servicio?.nombre || 'Servicio'}</td>
                          <td>{nombreDe(r.profesional)}</td>
                          <td>{precioCOP(r.servicio?.precio)}</td>
                          <td><span className={`owner-badge is-${String(r.estado).toLowerCase()}`}>{ESTADOS[r.estado] || r.estado}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
