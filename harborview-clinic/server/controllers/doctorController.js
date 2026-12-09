const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Specialization = require('../models/Specialization');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { str, escapeRegex, pick, normalizeSlots, normalizeDays } = require('../utils/helpers');
const { todayStr, nowTimeStr, toUtcDate, dayName } = require('../utils/dates');

const populateDoctor = (q) => q.populate('user', 'name email phone address').populate('specialization', 'name');

const buildFilter = async (query, activeOnly) => {
  const filter = activeOnly ? { isActive: true } : {};
  const spec = str(query.specialization).trim();
  if (spec && mongoose.isValidObjectId(spec)) filter.specialization = spec;

  const q = str(query.q).trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const [users, specs] = await Promise.all([
      User.find({ role: 'doctor', name: rx }).select('_id'),
      Specialization.find({ name: rx }).select('_id'),
    ]);
    filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { specialization: { $in: specs.map((s) => s._id) } }];
  }
  return filter;
};

const sortByName = (docs) => docs.sort((a, b) => (a.user?.name || '').localeCompare(b.user?.name || ''));

// ---- Public ----
exports.listDoctors = asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query, true);
  const doctors = sortByName(await populateDoctor(Doctor.find(filter)));
  res.json({ success: true, data: { doctors, count: doctors.length } });
});

exports.getDoctor = asyncHandler(async (req, res) => {
  const doctor = await populateDoctor(Doctor.findOne({ _id: req.params.id, isActive: true }));
  if (!doctor) throw new AppError('Doctor not found', 404);
  res.json({ success: true, data: { doctor } });
});

exports.getAvailability = asyncHandler(async (req, res) => {
  const { date } = req.query;
  const doctor = await Doctor.findOne({ _id: req.params.id, isActive: true });
  if (!doctor) throw new AppError('Doctor not found', 404);

  const today = todayStr();
  const base = { date, day: dayName(date), isWorkingDay: doctor.availableDays.includes(dayName(date)) };
  if (date < today || !base.isWorkingDay) return res.json({ success: true, data: { ...base, slots: [] } });

  const booked = await Appointment.find({
    doctor: doctor._id,
    appointmentDate: toUtcDate(date),
    slotActive: true,
  }).select('appointmentTime');
  const taken = new Set(booked.map((a) => a.appointmentTime));
  const now = nowTimeStr();

  const slots = [...doctor.timeSlots].sort().map((time) => ({
    time,
    available: !taken.has(time) && !(date === today && time <= now),
  }));
  res.json({ success: true, data: { ...base, slots } });
});

// ---- Doctor (self) ----
exports.getMyProfile = asyncHandler(async (req, res) => {
  const doctor = await populateDoctor(Doctor.findOne({ user: req.user._id }));
  if (!doctor) throw new AppError('Doctor profile not found', 404);
  res.json({ success: true, data: { doctor } });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new AppError('Doctor profile not found', 404);

  const fields = pick(req.body, ['qualifications', 'experience', 'description', 'consultationFee', 'profileImage', 'availableDays', 'timeSlots']);
  if (fields.availableDays) fields.availableDays = normalizeDays(fields.availableDays);
  if (fields.timeSlots) fields.timeSlots = normalizeSlots(fields.timeSlots);
  Object.assign(doctor, fields);
  await doctor.save();

  const userFields = pick(req.body, ['name', 'phone']);
  if (Object.keys(userFields).length) await User.updateOne({ _id: req.user._id }, userFields, { runValidators: true });

  const updated = await populateDoctor(Doctor.findById(doctor._id));
  res.json({ success: true, message: 'Profile updated', data: { doctor: updated } });
});

// ---- Admin ----
exports.adminListDoctors = asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query, false);
  const doctors = sortByName(await populateDoctor(Doctor.find(filter)));
  res.json({ success: true, data: { doctors, count: doctors.length } });
});

exports.createDoctor = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, specialization } = req.body;
  if (!(await Specialization.exists({ _id: specialization }))) throw new AppError('Specialization not found', 400);
  if (await User.exists({ email })) throw new AppError('An account with this email already exists', 409);

  const user = await User.create({ name, email, password, phone, address, role: 'doctor' });
  let doctor;
  try {
    const fields = pick(req.body, ['qualifications', 'experience', 'description', 'consultationFee', 'profileImage']);
    doctor = await Doctor.create({
      ...fields,
      user: user._id,
      specialization,
      availableDays: normalizeDays(req.body.availableDays || []),
      timeSlots: normalizeSlots(req.body.timeSlots || []),
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id); // roll back so no orphan user remains
    throw err;
  }
  const populated = await populateDoctor(Doctor.findById(doctor._id));
  res.status(201).json({ success: true, message: 'Doctor added', data: { doctor: populated } });
});

exports.updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError('Doctor not found', 404);

  if (req.body.specialization && !(await Specialization.exists({ _id: req.body.specialization }))) {
    throw new AppError('Specialization not found', 400);
  }
  const fields = pick(req.body, ['specialization', 'qualifications', 'experience', 'description', 'consultationFee', 'profileImage', 'availableDays', 'timeSlots']);
  if (fields.availableDays) fields.availableDays = normalizeDays(fields.availableDays);
  if (fields.timeSlots) fields.timeSlots = normalizeSlots(fields.timeSlots);
  Object.assign(doctor, fields);
  await doctor.save();

  const user = await User.findById(doctor.user);
  Object.assign(user, pick(req.body, ['name', 'phone', 'address']));
  if (req.body.password) user.password = req.body.password; // re-hashed by pre-save hook
  await user.save();

  const populated = await populateDoctor(Doctor.findById(doctor._id));
  res.json({ success: true, message: 'Doctor updated', data: { doctor: populated } });
});

exports.setDoctorStatus = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError('Doctor not found', 404);
  doctor.isActive = req.body.isActive;
  await doctor.save();
  // Deactivated doctors also cannot log in.
  await User.updateOne({ _id: doctor.user }, { isActive: req.body.isActive });
  const populated = await populateDoctor(Doctor.findById(doctor._id));
  res.json({ success: true, message: doctor.isActive ? 'Doctor activated' : 'Doctor deactivated', data: { doctor: populated } });
});

exports.deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError('Doctor not found', 404);
  if (await Appointment.exists({ doctor: doctor._id })) {
    throw new AppError('This doctor has appointment history and cannot be deleted. Deactivate the doctor instead.', 409);
  }
  await User.findByIdAndDelete(doctor.user);
  await doctor.deleteOne();
  res.json({ success: true, message: 'Doctor deleted' });
});
