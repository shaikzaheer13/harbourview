const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeSlots, normalizeDays } = require('../utils/helpers');

exports.getMine = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id }).select('availableDays timeSlots');
  if (!doctor) throw new AppError('Doctor profile not found', 404);
  res.json({ success: true, data: { availableDays: doctor.availableDays, timeSlots: doctor.timeSlots } });
});

exports.updateMine = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new AppError('Doctor profile not found', 404);
  doctor.availableDays = normalizeDays(req.body.availableDays);
  doctor.timeSlots = normalizeSlots(req.body.timeSlots);
  await doctor.save();
  // Appointments already booked keep their original date/time; only future bookings are affected.
  res.json({
    success: true,
    message: 'Availability updated',
    data: { availableDays: doctor.availableDays, timeSlots: doctor.timeSlots },
  });
});
