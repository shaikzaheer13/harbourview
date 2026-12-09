const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../utils/asyncHandler');
const { todayStr, toUtcDate } = require('../utils/dates');

exports.getStats = asyncHandler(async (req, res) => {
  const today = toUtcDate(todayStr());

  const [totalPatients, totalDoctors, activeDoctors, totalAppointments, byStatus, appointmentsToday, bySpecialization, recent] =
    await Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments(),
      Doctor.countDocuments({ isActive: true }),
      Appointment.countDocuments(),
      Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Appointment.countDocuments({ appointmentDate: today, status: { $in: ['Pending', 'Confirmed'] } }),
      Appointment.aggregate([
        { $lookup: { from: 'doctors', localField: 'doctor', foreignField: '_id', as: 'd' } },
        { $unwind: '$d' },
        { $group: { _id: '$d.specialization', count: { $sum: 1 } } },
        { $lookup: { from: 'specializations', localField: '_id', foreignField: '_id', as: 's' } },
        { $unwind: '$s' },
        { $project: { _id: 0, name: '$s.name', count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Appointment.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('patient', 'name')
        .populate({ path: 'doctor', select: 'user', populate: { path: 'user', select: 'name' } }),
    ]);

  const statusCounts = { Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 };
  byStatus.forEach((s) => (statusCounts[s._id] = s.count));

  res.json({
    success: true,
    data: {
      totalPatients,
      totalDoctors,
      activeDoctors,
      totalAppointments,
      pendingAppointments: statusCounts.Pending,
      appointmentsToday,
      statusCounts,
      bySpecialization,
      recentAppointments: recent,
    },
  });
});
