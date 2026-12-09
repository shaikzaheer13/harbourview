const mongoose = require('mongoose');
const { STATUSES, TIME_RE } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
  appointmentDate: { type: Date, required: true },
  appointmentTime: { type: String, required: true, match: TIME_RE },
  reason: { type: String, required: [true, 'Reason for visit is required'], trim: true, minlength: 3, maxlength: 500 },
  status: { type: String, enum: STATUSES, default: 'Pending' },
  // True while the slot is held (any status except Cancelled). Drives the unique index below.
  slotActive: { type: Boolean, default: true, select: false },
  createdAt: { type: Date, default: Date.now },
});

appointmentSchema.pre('validate', function () {
  this.slotActive = this.status !== 'Cancelled';
});

// Database-level guarantee against double booking, even for simultaneous requests:
// only one non-cancelled appointment may exist per doctor + date + time.
appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, appointmentTime: 1 },
  { unique: true, partialFilterExpression: { slotActive: true } }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
