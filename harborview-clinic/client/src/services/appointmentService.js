import api from './api';

export const getAppointments = (params = {}) =>
  api.get('/appointments', { params }).then((r) => r.data.data.appointments);
export const createAppointment = (payload) =>
  api.post('/appointments', payload).then((r) => r.data.data.appointment);
export const updateAppointmentStatus = (id, status) =>
  api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data.data.appointment);
export const getDoctorAvailability = (id, date) =>
  api.get(`/doctors/${id}/availability`, { params: { date } }).then((r) => r.data.data);
