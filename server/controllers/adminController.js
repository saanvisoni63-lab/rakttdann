import { User } from '../models/User.js';
import { Donor } from '../models/Donor.js';
import { BloodRequest } from '../models/BloodRequest.js';
import { Notification } from '../models/Notification.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { Testimonial, TESTIMONIAL_STATUSES } from '../models/Testimonial.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError, forbidden, notFound } from '../utils/AppError.js';

const paginate = (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

export const dashboard = catchAsync(async (req, res) => {
  const [
    userCount, donorCount, verifiedCount, availableCount, requestCount, unreadMessages,
    pendingTestimonials,
  ] = await Promise.all([
    User.countDocuments(),
    Donor.countDocuments(),
    Donor.countDocuments({ verificationStatus: 'verified' }),
    Donor.countDocuments({ isAvailable: true }),
    BloodRequest.countDocuments(),
    ContactMessage.countDocuments({ isRead: false }),
    Testimonial.countDocuments({ status: 'pending' }),
  ]);

  const [statusCounts, groupDemand, cityDemand, monthly, recentRequests, recentUsers] =
    await Promise.all([
      BloodRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      BloodRequest.aggregate([
        { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      BloodRequest.aggregate([
        { $group: { _id: '$city', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      BloodRequest.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      BloodRequest.find()
        .populate('requesterId', 'name')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      User.find().sort({ createdAt: -1 }).limit(6).lean(),
    ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));

  res.status(200).json({
    success: true,
    stats: {
      totalUsers: userCount,
      totalDonors: donorCount,
      verifiedDonors: verifiedCount,
      availableDonors: availableCount,
      totalRequests: requestCount,
      pendingRequests: statusMap.pending || 0,
      fulfilledRequests: statusMap.fulfilled || 0,
      flaggedRequests: statusMap.flagged || 0,
      unreadMessages,
      pendingTestimonials,
    },
    analytics: {
      statusBreakdown: statusCounts,
      demandByBloodGroup: groupDemand,
      demandByCity: cityDemand,
      monthlyRequests: monthly,
    },
    recentRequests: recentRequests.map((r) => ({
      id: r._id,
      requestId: r.requestId,
      bloodGroup: r.bloodGroup,
      city: r.city,
      status: r.status,
      emergencyLevel: r.emergencyLevel,
      requester: r.requesterId?.name,
      createdAt: r.createdAt,
    })),
    recentUsers: recentUsers.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    })),
  });
});

export const listUsers = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: new RegExp(safe, 'i') },
      { email: new RegExp(safe, 'i') },
      { phone: new RegExp(safe, 'i') },
    ];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    results: users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
    })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const listDonors = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (req.query.verificationStatus) filter.verificationStatus = req.query.verificationStatus;
  if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup.toUpperCase();
  if (req.query.search) {
    const users = await User.find({
      name: new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    }).select('_id');
    filter.userId = { $in: users.map((u) => u._id) };
  }
  const [donors, total] = await Promise.all([
    Donor.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Donor.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    results: donors,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const listRequests = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup.toUpperCase();
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { requestId: new RegExp(safe, 'i') },
      { patientName: new RegExp(safe, 'i') },
      { hospitalName: new RegExp(safe, 'i') },
    ];
  }
  const [requests, total] = await Promise.all([
    BloodRequest.find(filter)
      .populate('requesterId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BloodRequest.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    results: requests,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const listMessages = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (req.query.isRead === 'true' || req.query.isRead === 'false') {
    filter.isRead = req.query.isRead === 'true';
  }
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: new RegExp(safe, 'i') },
      { email: new RegExp(safe, 'i') },
      { subject: new RegExp(safe, 'i') },
    ];
  }
  const [results, total, unreadCount] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
    ContactMessage.countDocuments({ isRead: false }),
  ]);
  res.status(200).json({
    success: true,
    results: results.map((m) => ({
      id: m._id,
      name: m.name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      isRead: m.isRead,
      createdAt: m.createdAt,
    })),
    unreadCount,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/** Admin moderation queue for community stories. */
export const listTestimonials = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (TESTIMONIAL_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: new RegExp(safe, 'i') },
      { quote: new RegExp(safe, 'i') },
    ];
  }

  const [results, total, pendingCount] = await Promise.all([
    Testimonial.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Testimonial.countDocuments(filter),
    Testimonial.countDocuments({ status: 'pending' }),
  ]);

  res.status(200).json({
    success: true,
    results: results.map((t) => ({
      id: t._id,
      userId: t.userId,
      name: t.name,
      role: t.role,
      quote: t.quote,
      status: t.status,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    pendingCount,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const updateTestimonialStatus = catchAsync(async (req, res) => {
  const testimonial = await Testimonial.findById(req.params.id);
  if (!testimonial) throw notFound('Story not found.');
  if (!['approved', 'rejected'].includes(req.body.status)) {
    throw new AppError('Status must be approved or rejected.', 400);
  }

  testimonial.status = req.body.status;
  await testimonial.save({ validateBeforeSave: false });

  // Best-effort acknowledgement to the author; moderation already succeeded.
  try {
    await Notification.create({
      userId: testimonial.userId,
      title: testimonial.status === 'approved' ? 'Your story is live' : 'Your story was reviewed',
      message:
        testimonial.status === 'approved'
          ? 'Thank you for sharing. Your story is now visible on the home page.'
          : 'Thanks for sharing. Your story did not meet our community guidelines this time.',
      type: testimonial.status === 'approved' ? 'success' : 'info',
      relatedId: testimonial._id,
      link: '/dashboard?tab=stories',
    });
  } catch (error) {
    console.error('[testimonials] Could not notify the author:', error.message);
  }

  res.status(200).json({
    success: true,
    message: `Story ${testimonial.status}.`,
    testimonial: {
      id: testimonial._id,
      name: testimonial.name,
      role: testimonial.role,
      quote: testimonial.quote,
      status: testimonial.status,
      createdAt: testimonial.createdAt,
      updatedAt: testimonial.updatedAt,
    },
  });
});

export const markMessageRead = catchAsync(async (req, res) => {
  const message = await ContactMessage.findById(req.params.id);
  if (!message) throw notFound('Message not found.');
  message.isRead = true;
  await message.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: 'Message marked as read.' });
});

export const updateUser = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found.');
  if (user.role === 'admin' && req.body.role && req.body.role !== 'admin') {
    const admins = await User.countDocuments({ role: 'admin', isActive: true });
    if (admins <= 1) throw forbidden('At least one active administrator must remain.');
  }
  if (req.body.role && !['donor', 'requester', 'admin'].includes(req.body.role)) {
    throw new AppError('Invalid role.', 400);
  }
  ['name', 'role', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  });
  await user.save({ validateBeforeSave: false });
  res.status(200).json({
    success: true,
    message: 'User updated.',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    },
  });
});

export const deleteUser = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found.');
  if (user.role === 'admin') throw forbidden('Administrator accounts cannot be deleted here.');
  await Promise.all([
    Donor.deleteMany({ userId: user._id }),
    BloodRequest.deleteMany({ requesterId: user._id }),
    Notification.deleteMany({ userId: user._id }),
    PasswordResetToken.deleteMany({ userId: user._id }),
    Testimonial.deleteMany({ userId: user._id }),
  ]);
  await user.deleteOne();
  res.status(200).json({ success: true, message: 'User and associated records removed.' });
});

const csvCell = (value) => {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const getNested = (object, key) =>
  key.split('.').reduce((value, part) => (value == null ? undefined : value[part]), object);

const toCsv = (rows, columns) =>
  [columns.map(([label]) => csvCell(label)).join(',')]
    .concat(rows.map((row) => columns.map(([, key]) => csvCell(getNested(row, key))).join(',')))
    .join('\n');

export const exportCsv = catchAsync(async (req, res) => {
  const type = req.query.type || 'requests';
  let csv = '';
  let filename = 'bloodbridge-export.csv';

  if (type === 'users') {
    const users = await User.find().sort({ createdAt: -1 }).lean();
    csv = toCsv(users, [
      ['Name', 'name'],
      ['Email', 'email'],
      ['Phone', 'phone'],
      ['Role', 'role'],
      ['Active', 'isActive'],
      ['Registered', 'createdAt'],
    ]);
    filename = 'bloodbridge-users.csv';
  } else if (type === 'donors') {
    const donors = await Donor.find()
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .lean();
    csv = toCsv(donors, [
      ['Name', 'userId.name'],
      ['Email', 'userId.email'],
      ['Phone', 'userId.phone'],
      ['Blood Group', 'bloodGroup'],
      ['City', 'city'],
      ['State', 'state'],
      ['Available', 'isAvailable'],
      ['Verified', 'verificationStatus'],
    ]);
    filename = 'bloodbridge-donors.csv';
  } else {
    const requests = await BloodRequest.find().sort({ createdAt: -1 }).lean();
    csv = toCsv(requests, [
      ['Request ID', 'requestId'],
      ['Patient', 'patientName'],
      ['Blood Group', 'bloodGroup'],
      ['Units', 'unitsRequired'],
      ['Hospital', 'hospitalName'],
      ['City', 'city'],
      ['Emergency', 'emergencyLevel'],
      ['Status', 'status'],
      ['Created', 'createdAt'],
    ]);
    filename = 'bloodbridge-requests.csv';
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(`\uFEFF${csv}`);
});
