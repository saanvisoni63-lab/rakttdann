import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { Donor } from '../models/Donor.js';
import { Notification } from '../models/Notification.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError, conflict, unauthorized, notFound } from '../utils/AppError.js';
import { sendEmail } from '../utils/sendEmail.js';
import { pick, compact } from '../utils/pick.js';

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  createdAt: user.createdAt,
});

async function createDonorProfile(userId, body) {
  return Donor.create({
    userId,
    bloodGroup: body.bloodGroup,
    dateOfBirth: body.dateOfBirth,
    gender: body.gender || 'prefer-not-to-say',
    city: body.city,
    state: body.state,
    pincode: body.pincode,
    address: body.address,
    lastDonationDate: body.lastDonationDate,
    isAvailable: body.isAvailable ?? true,
    contactConsent: body.contactConsent ?? false,
    consent: body.consent === true,
  });
}

export const register = catchAsync(async (req, res) => {
  const { name, email, phone, password, role = 'requester' } = req.body;

  const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
  if (existing) {
    throw conflict(
      existing.email === email.toLowerCase()
        ? 'An account with this email already exists.'
        : 'An account with this phone number already exists.',
    );
  }

  if (role === 'donor') {
    const required = ['bloodGroup', 'dateOfBirth', 'city', 'state', 'pincode', 'consent'];
    const missing = required.filter((key) => req.body[key] === undefined || req.body[key] === null);
    if (missing.length || req.body.consent !== true) {
      throw new AppError(
        `Complete your donor profile: ${missing.join(', ')} and consent are required.`,
        400,
      );
    }
  }

  const user = await User.create({ name, email, phone, password, role });
  let donor = null;
  if (role === 'donor') donor = await createDonorProfile(user._id, req.body);

  await Notification.create({
    userId: user._id,
    title: 'Welcome to BloodBridge',
    message:
      role === 'donor'
        ? 'Your donor profile was created. Complete verification to help others find you.'
        : 'Your account is ready. You can now submit a blood request.',
    type: 'system',
  });

  const token = user.generateAuthToken();
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: safeUser(user),
    donor,
  });
});

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw unauthorized('Incorrect email or password.');
  }
  if (!user.isActive) throw new AppError('This account has been deactivated.', 403);

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const donor = await Donor.findOne({ userId: user._id });
  res.status(200).json({
    success: true,
    message: `Welcome back, ${user.name.split(' ')[0]}.`,
    token: user.generateAuthToken(),
    user: safeUser(user),
    donor,
  });
});

export const getMe = catchAsync(async (req, res) => {
  const donor = await Donor.findOne({ userId: req.user._id });
  res.status(200).json({ success: true, user: safeUser(req.user), donor });
});

export const updateMe = catchAsync(async (req, res) => {
  const allowed = pick(req.body, ['name', 'phone']);
  if (allowed.phone && !/^[0-9]{10}$/.test(allowed.phone)) {
    throw new AppError('Phone number must be exactly 10 digits.', 400);
  }
  const duplicate = allowed.phone
    ? await User.findOne({ phone: allowed.phone, _id: { $ne: req.user._id } })
    : null;
  if (duplicate) throw conflict('This phone number is already in use.');

  const user = await User.findByIdAndUpdate(req.user._id, compact(allowed), {
    new: true,
    runValidators: true,
  });
  res.status(200).json({ success: true, message: 'Profile updated.', user: safeUser(user) });
});

export const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw unauthorized('Your current password is incorrect.');
  }
  user.password = newPassword;
  await user.save();
  res.status(200).json({
    success: true,
    message: 'Password changed. Please log in again on other devices.',
    token: user.generateAuthToken(),
  });
});

export const logout = catchAsync(async (req, res) => {
  // JWTs are stateless: the client discards the token. An active session flag
  // could be added here for server-side revocation in a hardened deployment.
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
});

export const forgotPassword = catchAsync(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });

  // Always respond the same way to avoid account enumeration.
  const generic = 'If that email is registered, a password reset link has been sent.';
  if (!user) return res.status(200).json({ success: true, message: generic });

  await PasswordResetToken.deleteMany({ userId: user._id });
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(
    Date.now() + Number(process.env.RESET_TOKEN_EXPIRES_MINUTES || 30) * 60 * 1000,
  );
  await PasswordResetToken.create({ userId: user._id, tokenHash, expiresAt });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const link = `${clientUrl}/reset-password?token=${rawToken}`;
  const result = await sendEmail({
    to: user.email,
    subject: 'Reset your BloodBridge password',
    text: `Hello ${user.name},\n\nUse this link to reset your password: ${link}\n\nThis link expires in 30 minutes. If you did not request it, ignore this email.`,
  });

  const response = { success: true, message: generic };
  // Only surface the token in local development where no SMTP is configured.
  if (result.preview && process.env.NODE_ENV !== 'production') {
    response.devResetLink = link;
  }
  res.status(200).json(response);
});

export const resetPassword = catchAsync(async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const record = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });
  if (!record) throw new AppError('This reset link is invalid or has expired.', 400);

  const user = await User.findById(record.userId).select('+password');
  if (!user) throw notFound('Account not found.');
  user.password = req.body.password;
  await user.save();

  record.usedAt = new Date();
  await record.save();
  await PasswordResetToken.deleteMany({ userId: user._id });

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now log in.',
  });
});
