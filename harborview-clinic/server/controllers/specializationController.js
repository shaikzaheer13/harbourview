const Specialization = require('../models/Specialization');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const [specializations, counts] = await Promise.all([
    Specialization.find().sort({ name: 1 }),
    Doctor.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$specialization', n: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  const data = specializations.map((s) => ({ ...s.toObject(), doctorCount: map.get(String(s._id)) || 0 }));
  res.json({ success: true, data: { specializations: data } });
});

exports.create = asyncHandler(async (req, res) => {
  const spec = await Specialization.create({ name: req.body.name, description: req.body.description });
  res.status(201).json({ success: true, message: 'Specialization added', data: { specialization: spec } });
});

exports.update = asyncHandler(async (req, res) => {
  const spec = await Specialization.findById(req.params.id);
  if (!spec) throw new AppError('Specialization not found', 404);
  spec.name = req.body.name;
  if (req.body.description !== undefined) spec.description = req.body.description;
  await spec.save();
  res.json({ success: true, message: 'Specialization updated', data: { specialization: spec } });
});

exports.remove = asyncHandler(async (req, res) => {
  const spec = await Specialization.findById(req.params.id);
  if (!spec) throw new AppError('Specialization not found', 404);
  if (await Doctor.exists({ specialization: spec._id })) {
    throw new AppError('This specialization is assigned to doctors. Reassign them first.', 409);
  }
  await spec.deleteOne();
  res.json({ success: true, message: 'Specialization deleted' });
});
