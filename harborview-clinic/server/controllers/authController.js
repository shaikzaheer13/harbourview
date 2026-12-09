const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendToken, clearToken } = require('../utils/token');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (await User.exists({ email })) throw new AppError('An account with this email already exists', 409);

  // Public registration always creates a patient — role cannot be chosen by the client.
  const user = await User.create({ name, email, password, phone, address, role: 'patient' });
  sendToken(res, user);
  res.status(201).json({ success: true, message: 'Registration successful', data: { user } });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email / wrong password to avoid user enumeration.
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated. Please contact the clinic.', 403);

  sendToken(res, user);
  res.json({ success: true, message: 'Logged in', data: { user } });
});

exports.logout = (req, res) => {
  clearToken(res);
  res.json({ success: true, message: 'Logged out' });
};

exports.me = (req, res) => res.json({ success: true, data: { user: req.user } });
