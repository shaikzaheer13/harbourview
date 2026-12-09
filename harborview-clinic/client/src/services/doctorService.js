import api from './api';

export const getDoctors = (params = {}) => api.get('/doctors', { params }).then((r) => r.data.data.doctors);
export const getDoctor = (id) => api.get(`/doctors/${id}`).then((r) => r.data.data.doctor);
export const getSpecializations = () => api.get('/specializations').then((r) => r.data.data.specializations);
