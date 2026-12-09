const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ROLES = ['patient', 'doctor', 'admin'];
const STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

module.exports = { DAYS, ROLES, STATUSES, TIME_RE };
