const User = require('../models/User');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { str, escapeRegex } = require('../utils/helpers');
const { ROLES } = require('../utils/constants');

exports.getProfile = (req, res) => res.json({ success: true, data: { user: req.user } });

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const { name, phone, address, currentPassword, newPassword } = req.body;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (newPassword) {
    if (!(await user.comparePassword(currentPassword))) throw new AppError('Current password is incorrect', 400);
    user.password = newPassword;
  }
  await user.save();
  res.json({ success: true, message: 'Profile updated', data: { user } });
});

// ---- Admin ----
exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  const role = str(req.query.role);
  if (ROLES.includes(role)) filter.role = role;
  const q = str(req.query.q).trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json({ success: true, data: { users, count: users.length } });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw new AppError('User not found', 404);
  if (target._id.equals(req.user._id)) throw new AppError('You cannot change your own role or status', 400);

  const { role, isActive } = req.body;
  if (role !== undefined && role !== target.role) {
    if (target.role === 'doctor') throw new AppError('Doctor accounts are managed from the Doctors page', 400);
    target.role = role;
  }
  if (isActive !== undefined) {
    target.isActive = isActive;
    if (target.role === 'doctor') await Doctor.updateOne({ user: target._id }, { isActive });
  }
  await target.save();
  res.json({ success: true, message: 'User updated', data: { user: target } });
});
