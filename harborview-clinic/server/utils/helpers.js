const { DAYS } = require('./constants');

// Only accept plain strings from query/body (blocks NoSQL operator injection like ?q[$ne]=x)
const str = (v) => (typeof v === 'string' ? v : '');
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (obj, keys) =>
  keys.reduce((acc, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});
const normalizeSlots = (arr) => [...new Set(arr)].sort();
const normalizeDays = (arr) => [...new Set(arr)].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));

module.exports = { str, escapeRegex, pick, normalizeSlots, normalizeDays };
