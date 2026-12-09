import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api` : '/api';
const api = axios.create({ baseURL: API_BASE, withCredentials: true });

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.request && !err.response) return 'Cannot reach the server. Please make sure the backend is running.';
  return fallback;
};

// Turns the API's validation `details` array into { fieldName: message }
export const getFieldErrors = (err) => {
  const details = err?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, d) => (d.field && !acc[d.field] ? { ...acc, [d.field]: d.message } : acc), {});
};

export default api;
