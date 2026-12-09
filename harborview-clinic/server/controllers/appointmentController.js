const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { str, escapeRegex } = require('../utils/helpers');
const { STATUSES } = require('../utils/constants');
const { isValidDateStr, toUtcDate, dayName, todayStr, nowTimeStr, dateToStr } = require('../utils/dates');

const populateAppt = (q) =>
  q
    .populate('patient', 'name email phone address')
    .populate({
      path: 'doctor',
      select: 'user specialization consultationFee profileImage',
      populate: [{ path: 'user', select: 'name email phone' }, { path: 'specialization', select: 'name' }],
    });

const getMyDoctorId = async (userId) => {
  const doc = await Doctor.findOne({ user: userId }).select('_id');
  if (!doc) throw new AppError('Doctor profile not found', 404);
  return doc._id;
};

// Who may do what to an appointment's status
const TRANSITIONS = {
  patient: { Pending: ['Cancelled'], Confirmed: ['Cancelled'] },
  doctor: { Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Completed', 'Cancelled'] },
};

// ---- Create (patients) ----
exports.create = asyncHandler(async (req, res) => {
  const { doctorId, date, time, reason } = req.body;
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) throw new AppError('Doctor not found or not accepting appointments', 404);

  const today = todayStr();
  if (date < today) throw new AppError('You cannot book an appointment in the past', 400);
  if (!doctor.availableDays.includes(dayName(date))) throw new AppError(`The doctor does not work on ${dayName(date)}s`, 400);
  if (!doctor.timeSlots.includes(time)) throw new AppError('That time slot is not offered by this doctor', 400);
  if (date === today && time <= nowTimeStr()) throw new AppError('That time has already passed', 400);

  const appointmentDate = toUtcDate(date);
  if (await Appointment.exists({ patient: req.user._id, appointmentDate, appointmentTime: time, slotActive: true })) {
    throw new AppError('You already have an appointment at this date and time', 409);
  }

  // The unique partial index on (doctor, date, time) rejects simultaneous bookings;
  // the error handler turns that duplicate-key error into a friendly 409.
  const appt = await Appointment.create({
    patient: req.user._id,
    doctor: doctor._id,
    appointmentDate,
    appointmentTime: time,
    reason,
  });
  const populated = await populateAppt(Appointment.findById(appt._id));
  res.status(201).json({ success: true, message: 'Appointment requested successfully', data: { appointment: populated } });
});

// ---- List (scoped by role) ----
exports.list = asyncHandler(async (req, res) => {
  const { role } = req.user;
  const conditions = [];

  if (role === 'patient') conditions.push({ patient: req.user._id });
  if (role === 'doctor') conditions.push({ doctor: await getMyDoctorId(req.user._id) });

  const status = str(req.query.status);
  if (STATUSES.includes(status)) conditions.push({ status });

  const date = str(req.query.date);
  if (isValidDateStr(date)) conditions.push({ appointmentDate: toUtcDate(date) });
  const from = str(req.query.from), to = str(req.query.to);
  if (isValidDateStr(from)) conditions.push({ appointmentDate: { $gte: toUtcDate(from) } });
  if (isValidDateStr(to)) conditions.push({ appointmentDate: { $lte: toUtcDate(to) } });

  const doctorParam = str(req.query.doctor);
  if (role === 'admin' && mongoose.isValidObjectId(doctorParam)) conditions.push({ doctor: doctorParam });

  const today = toUtcDate(todayStr());
  const when = str(req.query.when);
  if (when === 'upcoming') {
    conditions.push({ appointmentDate: { $gte: today }, status: { $in: ['Pending', 'Confirmed'] } });
  } else if (when === 'past') {
    conditions.push({ $or: [{ appointmentDate: { $lt: today } }, { status: { $in: ['Completed', 'Cancelled'] } }] });
  }

  const q = str(req.query.q).trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const users = await User.find({ name: rx }).select('_id');
    const ids = users.map((u) => u._id);
    const or = [{ reason: rx }];
    if (role !== 'doctor') {
      const docs = await Doctor.find({ user: { $in: ids } }).select('_id');
      or.push({ doctor: { $in: docs.map((d) => d._id) } });
    }
    if (role !== 'patient') or.push({ patient: { $in: ids } });
    conditions.push({ $or: or });
  }

  const filter = conditions.length ? { $and: conditions } : {};
  const asc = when === 'upcoming';
  const limit = Math.min(parseInt(req.query.limit, 10) || 300, 500);

  const appointments = await populateAppt(
    Appointment.find(filter)
      .sort({ appointmentDate: asc ? 1 : -1, appointmentTime: asc ? 1 : -1 })
      .limit(limit)
  );
  res.json({ success: true, data: { appointments, count: appointments.length } });
});

const loadScoped = async (req) => {
  const appt = await Appointment.findById(req.params.id).select('+slotActive');
  if (!appt) throw new AppError('Appointment not found', 404);
  if (req.user.role === 'patient' && !appt.patient.equals(req.user._id)) throw new AppError('Appointment not found', 404);
  if (req.user.role === 'doctor') {
    const myId = await getMyDoctorId(req.user._id);
    if (!appt.doctor.equals(myId)) throw new AppError('Appointment not found', 404);
  }
  return appt;
};

exports.getOne = asyncHandler(async (req, res) => {
  await loadScoped(req);
  const appointment = await populateAppt(Appointment.findById(req.params.id));
  res.json({ success: true, data: { appointment } });
});

// ---- Status changes ----
exports.updateStatus = asyncHandler(async (req, res) => {
  const appt = await loadScoped(req);
  const next = req.body.status;
  const { role } = req.user;

  if (appt.status === next) throw new AppError(`Appointment is already ${next.toLowerCase()}`, 400);

  if (role !== 'admin') {
    const allowed = (TRANSITIONS[role] && TRANSITIONS[role][appt.status]) || [];
    if (!allowed.includes(next)) {
      throw new AppError(`You cannot change an appointment from ${appt.status} to ${next}`, 403);
    }
    const apptDate = dateToStr(appt.appointmentDate);
    if (role === 'doctor' && next === 'Completed' && apptDate > todayStr()) {
      throw new AppError('You cannot complete an appointment that has not happened yet', 400);
    }
    if (role === 'patient' && apptDate < todayStr()) {
      throw new AppError('Past appointments cannot be cancelled', 400);
    }
  }

  appt.status = next;
  await appt.save(); // save() (not update) so the slotActive hook runs
  const appointment = await populateAppt(Appointment.findById(appt._id));
  res.json({ success: true, message: `Appointment ${next.toLowerCase()}`, data: { appointment } });
});
