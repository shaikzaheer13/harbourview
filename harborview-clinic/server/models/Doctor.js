const mongoose = require('mongoose');
const { DAYS, TIME_RE } = require('../utils/constants');

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: mongoose.Schema.Types.ObjectId, ref: 'Specialization', required: true },
    qualifications: [{ type: String, trim: true }],
    experience: { type: Number, min: 0, default: 0 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    consultationFee: { type: Number, min: 0, default: 0 },
    profileImage: { type: String, trim: true, default: '' },
    availableDays: [{ type: String, enum: DAYS }],
    timeSlots: [{ type: String, match: TIME_RE }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
