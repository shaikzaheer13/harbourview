// Appointment dates are exchanged as "YYYY-MM-DD" and stored as UTC midnight Dates.
const JS_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n) => String(n).padStart(2, '0');

const isValidDateStr = (s) =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
  new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

const toUtcDate = (s) => new Date(`${s}T00:00:00Z`);
const dateToStr = (d) => new Date(d).toISOString().slice(0, 10);
const dayName = (s) => JS_DAYS[toUtcDate(s).getUTCDay()];
const addDays = (s, n) => dateToStr(new Date(toUtcDate(s).getTime() + n * 86400000));

// "Today" and "now" use the server's local clock (the clinic's timezone).
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const nowTimeStr = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

module.exports = { isValidDateStr, toUtcDate, dateToStr, dayName, addDays, todayStr, nowTimeStr };
