const jwt = require('jsonwebtoken');

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
  path: '/',
});

exports.sendToken = (res, user) => {
  const token = jwt.sign({ id: user._id }, process.env.SESSION_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { ...cookieOptions(), maxAge: MAX_AGE });
};

exports.clearToken = (res) => res.clearCookie('token', cookieOptions());
