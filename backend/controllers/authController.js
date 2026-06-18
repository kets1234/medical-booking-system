const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler } = require('../utils/crudController');
const sendEmail = require('../utils/sendEmail');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, dateOfBirth, gender, address } = req.body;

  const user = await User.create({
    name,
    email,
    password,
    phone,
    dateOfBirth,
    gender,
    address,
    role: 'patient',
  });

  res.status(201).json({ token: signToken(user), user: sanitizeUser(user) });
});

const loginWithRole = (allowedRole) =>
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (allowedRole && user.role !== allowedRole) {
      return res.status(403).json({ message: `This login is only for ${allowedRole}s` });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is disabled' });
    }

    res.json({ token: signToken(user), user: sanitizeUser(user) });
  });

const login = loginWithRole();
const patientLogin = loginWithRole('patient');
const doctorLogin = loginWithRole('doctor');
const adminLogin = loginWithRole('admin');

const me = asyncHandler(async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const user = await User.findOne({ email }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    return res.json({ message: 'If an account exists, password reset instructions have been sent' });
  }

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetBaseUrl =
    process.env.PASSWORD_RESET_URL || `${process.env.CLIENT_URL || 'http://localhost:19006'}/reset-password`;
  const resetUrl = `${resetBaseUrl}?token=${resetToken}`;
  const message = `Use this link to reset your password. This link expires in 15 minutes: ${resetUrl}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset your Medical Booking password',
    text: message,
    html: `<p>${message}</p>`,
  });

  res.json({ message: 'If an account exists, password reset instructions have been sent' });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({ message: 'Token and new password are required' });
  }

  const passwordResetToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    return res.status(400).json({ message: 'Password reset token is invalid or expired' });
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({ token: signToken(user), user: sanitizeUser(user) });
});

module.exports = {
  register,
  login,
  patientLogin,
  doctorLogin,
  adminLogin,
  me,
  forgotPassword,
  resetPassword,
};
