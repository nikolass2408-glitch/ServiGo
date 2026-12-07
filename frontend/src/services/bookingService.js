import API from './api';

export const bookingService = {
  getReservas: async () => {
    const response = await API.get('/reservas/lista/');
    return response.data;
  },

  getDisponibilidad: async (profesional, fecha, servicio, excluirReserva) => {
    const response = await API.get('/reservas/disponibilidad/', {
      params: { profesional, fecha, servicio, excluirReserva }
    });
    return response.data;
  },

  crearReserva: async (reservaData) => {
    const response = await API.post('/reservas/', reservaData);
    return response.data;
  },

  confirmarReserva: async (id) => {
    const response = await API.patch(
      `/reservas/${id}/confirmar/`
    );

    return response.data;
  },

  rechazarReserva: async (id) => {
    const response = await API.patch(`/reservas/${id}/rechazar/`);
    return response.data;
  },

  completarReserva: async (id) => {
    const response = await API.patch(`/reservas/${id}/completar/`);
    return response.data;
  },

  calificarReserva: async (id, calificacion) => {
    const response = await API.patch(`/reservas/${id}/calificacion/`, { calificacion });
    return response.data;
  },

  cancelarReserva: async (id) => {
    const response = await API.patch(`/reservas/${id}/cancelar/`);
    return response.data;
  },

  reprogramarReserva: async (id, fecha, hora) => {
    const response = await API.patch(`/reservas/${id}/reprogramar/`, {
      fecha,
      hora
    });
    return response.data;
  },

  obtenerReserva: async (id) => {
    const response = await API.get(
      `/reservas/${id}/`
    );

    return response.data;
  }
};
