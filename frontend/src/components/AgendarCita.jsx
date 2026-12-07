import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  MapPin,
  Star,
  X
} from 'lucide-react';
import API from '../services/api';
import './AgendarCita.css';

const DIAS_VISIBLES = 7;
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const normalizar = (valor) => String(valor || '')
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .trim()
  .toLowerCase();

const aISO = (fecha) =>
  `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;

const sumarDias = (fecha, dias) => {
  const copia = new Date(fecha);
  copia.setDate(copia.getDate() + dias);
  return copia;
};

const formatoHora = (hora) => {
  const [h, m] = String(hora).split(':').map(Number);
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

const fechaLarga = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-CO', {
  weekday: 'long', day: 'numeric', month: 'long'
});

const imagenUrl = (ruta) => {
  if (!ruta) return '';
  return ruta.startsWith('/uploads/') ? new URL(ruta, API.defaults.baseURL).toString() : ruta;
};

const iniciales = (texto) =>
  String(texto || '').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'P';

function Rating({ promedio, total }) {
  if (!total) return <span className="agc-rating agc-rating--new"><Star size={14} /> Nuevo</span>;
  return (
    <span className="agc-rating">
      <Star size={14} fill="#f5b301" color="#f5b301" />
      <strong>{Number(promedio).toFixed(1)}</strong>
      <span>({total} {total === 1 ? 'reseña' : 'reseñas'})</span>
    </span>
  );
}

/**
 * Agendar cita: 1) seleccionar profesional  2) ver disponibilidad semanal y elegir hora.
 * onConfirmar({ servicio, fecha, hora }) debe crear la reserva (y lanzar error si falla).
 */
export default function AgendarCita({ servicio, servicios = [], onClose, onConfirmar }) {
  /* ---------- profesionales que ofrecen el servicio ---------- */
  const opciones = useMemo(() => {
    const mismoNegocio = servicio.empresa
      ? servicios.filter((s) => normalizar(s.empresa) === normalizar(servicio.empresa))
      : [];
    const mismoNombre = servicios.filter((s) => normalizar(s.nombre) === normalizar(servicio.nombre));
    // Primero: el mismo servicio con otros profesionales del negocio; si no hay, cualquiera del negocio.
    const mismoServicioEnNegocio = mismoNegocio.filter((s) => normalizar(s.nombre) === normalizar(servicio.nombre));
    const base = mismoServicioEnNegocio.length > 1
      ? mismoServicioEnNegocio
      : mismoNegocio.length
        ? mismoNegocio
        : mismoNombre;
    const filtrada = servicio.esProfesionalDemo ? base.filter((s) => s.esProfesionalDemo) : base;
    const lista = [servicio, ...filtrada];
    return [...new Map(lista.map((s) => [String(s.profesionalId || s.id), s])).values()];
  }, [servicio, servicios]);

  const [elegidoId, setElegidoId] = useState(String(servicio.id));
  const elegido = opciones.find((o) => String(o.id) === elegidoId) || opciones[0];

  /* ---------- calendario ---------- */
  const [inicio] = useState(() => {
    const hoy = new Date();
    hoy.setHours(12, 0, 0, 0);
    return hoy;
  });
  const [semana, setSemana] = useState(0);
  const dias = useMemo(
    () => Array.from({ length: DIAS_VISIBLES }, (_, i) => sumarDias(inicio, semana * DIAS_VISIBLES + i)),
    [inicio, semana]
  );
  const [disponibilidad, setDisponibilidad] = useState({});
  const [slot, setSlot] = useState(null);
  const [recarga, setRecarga] = useState(0);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState(null);

  useEffect(() => {
    if (!elegido) return undefined;
    let activo = true;
    const profesionalId = elegido.profesionalId;
    const servicioId = elegido.id;

    dias.forEach((dia) => {
      const fecha = aISO(dia);
      const clave = `${servicioId}|${fecha}`;
      setDisponibilidad((actual) => (actual[clave] ? actual : { ...actual, [clave]: { cargando: true, horas: [] } }));
      API.get('/reservas/disponibilidad/', { params: { profesional: profesionalId, fecha, servicio: servicioId } })
        .then(({ data }) => {
          if (!activo) return;
          const item = data.servicios?.find((s) => String(s.servicio.id || s.servicio._id) === String(servicioId));
          setDisponibilidad((actual) => ({ ...actual, [clave]: { cargando: false, horas: item?.horariosDisponibles || [] } }));
        })
        .catch((requestError) => {
          if (!activo) return;
          setDisponibilidad((actual) => ({
            ...actual,
            [clave]: { cargando: false, horas: [], error: requestError.response?.data?.error || 'Sin conexión' }
          }));
        });
    });
    return () => { activo = false; };
  }, [elegido, dias, recarga]);

  const elegirProfesional = (opcion) => {
    setElegidoId(String(opcion.id));
    setSlot(null);
    setError('');
  };

  const reservar = async () => {
    if (!elegido || !slot) return;
    setEnviando(true);
    setError('');
    try {
      await onConfirmar({ servicio: elegido, fecha: slot.fecha, hora: slot.hora });
      setExito({ ...slot, profesional: elegido.profesionalNombre, servicio: elegido.nombre });
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || 'No se pudo crear la reserva.');
      // Refresca la disponibilidad del día por si la hora fue tomada.
      setDisponibilidad((actual) => {
        const copia = { ...actual };
        delete copia[`${elegido.id}|${slot.fecha}`];
        return copia;
      });
      setSlot(null);
      setRecarga((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  };

  const rangoTexto = `${dias[0].toLocaleDateString('es-CO', { month: 'short', day: '2-digit' })} – ${dias[dias.length - 1].toLocaleDateString('es-CO', { month: 'short', day: '2-digit', year: 'numeric' })}`;

  return (
    <div className="agc-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="agc-modal" role="dialog" aria-modal="true" aria-labelledby="agc-titulo">
        <button type="button" className="agc-close" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>

        {/* ENCABEZADO */}
        <header className="agc-hero">
          <div>
            <span className="agc-hero__kicker">{elegido?.empresa || elegido?.categoria || 'ServiGo'}</span>
            <h2 id="agc-titulo">Agenda tu cita</h2>
            <p>{servicio.nombre} · Selecciona un profesional y encuentra su disponibilidad</p>
          </div>
          <div className="agc-hero__badge"><CalendarDays size={40} /></div>
        </header>

        {exito ? (
          <div className="agc-success">
            <CircleCheck size={56} />
            <h3>¡Reserva agendada!</h3>
            <p>Tu solicitud fue enviada a <strong>{exito.profesional}</strong> y está pendiente de confirmación.</p>
            <div className="agc-success__details">
              <span><BriefcaseBusiness size={16} /> {exito.servicio}</span>
              <span><CalendarDays size={16} /> {fechaLarga(exito.fecha)}</span>
              <span><Clock3 size={16} /> {formatoHora(exito.hora)}</span>
            </div>
            <button type="button" className="agc-btn agc-btn--primary" onClick={onClose}>Listo</button>
          </div>
        ) : (
          <div className="agc-body">
            {/* PASO 1 */}
            <div className="agc-step-title"><span>1</span><h3>Selecciona un profesional</h3></div>
            <div className="agc-pros">
              {opciones.map((opcion) => {
                const seleccionado = String(opcion.id) === String(elegido?.id);
                const foto = imagenUrl(opcion.profesionalImagen);
                return (
                  <article key={opcion.id} className={`agc-pro${seleccionado ? ' is-selected' : ''}`}>
                    {seleccionado && <CircleCheck className="agc-pro__check" size={26} />}
                    <div className="agc-pro__photo">
                      {foto ? <img src={foto} alt="" /> : <span>{iniciales(opcion.profesionalNombre)}</span>}
                    </div>
                    <span className="agc-badge">Disponible</span>
                    <strong className="agc-pro__name">{opcion.profesionalNombre || opcion.profesional}</strong>
                    <span className="agc-pro__role">{opcion.especialidad || opcion.profesionalTipo || opcion.categoria}</span>
                    {opciones.length > 1 && opcion.nombre !== servicio.nombre && <span className="agc-pro__service">{opcion.nombre}</span>}
                    <Rating promedio={opcion.calificacionPromedio} total={opcion.totalCalificaciones} />
                    <button type="button" className="agc-btn agc-btn--select" onClick={() => elegirProfesional(opcion)} aria-pressed={seleccionado}>
                      <CalendarDays size={16} /> {seleccionado ? 'Seleccionado' : 'Seleccionar'}
                    </button>
                  </article>
                );
              })}
            </div>

            {/* PASO 2 */}
            <div className="agc-step-title"><span>2</span><h3>Ver disponibilidad</h3></div>
            {elegido && (
              <div className="agc-availability">
                <aside className="agc-summary">
                  <div className="agc-summary__pro">
                    <div className="agc-pro__photo agc-pro__photo--sm">
                      {imagenUrl(elegido.profesionalImagen) ? <img src={imagenUrl(elegido.profesionalImagen)} alt="" /> : <span>{iniciales(elegido.profesionalNombre)}</span>}
                    </div>
                    <div>
                      <strong>{elegido.profesionalNombre}</strong>
                      <small>{elegido.especialidad || elegido.profesionalTipo}</small>
                      <Rating promedio={elegido.calificacionPromedio} total={elegido.totalCalificaciones} />
                    </div>
                  </div>
                  <p>{elegido.profesionalDescripcion || elegido.descripcion || `Especialista en ${String(elegido.nombre).toLowerCase()}.`}</p>
                  <ul>
                    <li><BriefcaseBusiness size={15} /> {elegido.nombre}</li>
                    <li><Clock3 size={15} /> {elegido.duracion}</li>
                    {elegido.ubicacion && <li><MapPin size={15} /> {elegido.ubicacion}</li>}
                  </ul>
                  <div className="agc-summary__price">
                    <span>Total</span>
                    <strong>${Number(elegido.precio || 0).toLocaleString('es-CO')} COP</strong>
                  </div>
                </aside>

                <div className="agc-calendar">
                  <div className="agc-calendar__head">
                    <button type="button" disabled={semana === 0} onClick={() => { setSemana(semana - 1); }} aria-label="Días anteriores"><ChevronLeft size={20} /></button>
                    <span><CalendarDays size={17} /> {rangoTexto}</span>
                    <button type="button" disabled={semana >= 8} onClick={() => { setSemana(semana + 1); }} aria-label="Días siguientes"><ChevronRight size={20} /></button>
                  </div>
                  <div className="agc-calendar__grid">
                    {dias.map((dia) => {
                      const fecha = aISO(dia);
                      const estado = disponibilidad[`${elegido.id}|${fecha}`];
                      const esHoy = fecha === aISO(inicio);
                      return (
                        <div key={fecha} className="agc-day">
                          <div className={`agc-day__head${slot?.fecha === fecha ? ' is-active' : ''}`}>
                            <strong>{esHoy ? 'Hoy' : DIAS_CORTOS[dia.getDay()]}</strong>
                            <small>{dia.toLocaleDateString('es-CO', { month: 'short', day: '2-digit' })}</small>
                          </div>
                          <div className="agc-day__slots">
                            {!estado || estado.cargando ? (
                              <span className="agc-day__loading" />
                            ) : estado.horas.length === 0 ? (
                              <span className="agc-day__empty">{estado.error ? 'Error' : 'Sin cupos'}</span>
                            ) : estado.horas.map((hora) => {
                              const activo = slot?.fecha === fecha && slot?.hora === hora;
                              return (
                                <button key={hora} type="button" className={`agc-slot${activo ? ' is-selected' : ''}`} onClick={() => { setSlot({ fecha, hora }); setError(''); }}>
                                  {formatoHora(hora)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {error && <p className="agc-error" role="alert">{error}</p>}
          </div>
        )}

        {!exito && (
          <footer className="agc-footer">
            <button type="button" className="agc-btn agc-btn--outline" onClick={onClose}><ArrowLeft size={17} /> Volver</button>
            <span className="agc-footer__info">
              {slot ? <>Cita: <strong>{fechaLarga(slot.fecha)} · {formatoHora(slot.hora)}</strong></> : 'Elige un horario disponible'}
            </span>
            <button type="button" className="agc-btn agc-btn--primary" disabled={!slot || enviando} onClick={reservar}>
              <CalendarCheck size={18} /> {enviando ? 'Reservando…' : 'Reservar Cita'}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
