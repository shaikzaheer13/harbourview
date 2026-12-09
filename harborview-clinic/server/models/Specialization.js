const mongoose = require('mongoose');

const specializationSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], unique: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, default: '', maxlength: 300 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Specialization', specializationSchema);
