const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { str, escapeRegex } = require('../utils/helpers');

// Admin: all patients with their appointment counts
exports.listPatients = asyncHandler(async (req, res) => {
  const filter = { role: 'patient' };
  const q = str(req.query.q).trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [patients, counts] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).limit(500),
    Appointment.aggregate([{ $group: { _id: '$patient', n: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  const data = patients.map((p) => ({ ...p.toJSON(), appointmentCount: map.get(String(p._id)) || 0 }));
  res.json({ success: true, data: { patients: data, count: data.length } });
});

// Doctor: only patients who have booked with this doctor
exports.myPatients = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id }).select('_id');
  if (!doctor) throw new AppError('Doctor profile not found', 404);
  const ids = await Appointment.distinct('patient', { doctor: doctor._id });
  const patients = await User.find({ _id: { $in: ids } }).sort({ name: 1 });
  res.json({ success: true, data: { patients, count: patients.length } });
});

exports.getPatient = asyncHandler(async (req, res) => {
  const patient = await User.findOne({ _id: req.params.id, role: 'patient' });
  if (!patient) throw new AppError('Patient not found', 404);

  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id }).select('_id');
    const related = doctor && (await Appointment.exists({ doctor: doctor._id, patient: patient._id }));
    if (!related) throw new AppError('Patient not found', 404); // doctors only see their own patients
  }
  res.json({ success: true, data: { patient } });
});
