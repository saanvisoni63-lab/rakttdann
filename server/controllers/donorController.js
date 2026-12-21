import { Donor } from '../models/Donor.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError, conflict, forbidden, notFound } from '../utils/AppError.js';
import { pick, compact } from '../utils/pick.js';

const PUBLIC_FIELDS =
  '_id bloodGroup city state pincode isAvailable verificationStatus lastDonationDate totalDonations createdAt updatedAt';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 9));
  return { page, limit, skip: (page - 1) * limit };
};

/** Public search — never returns phone, email or street address. */
export const searchDonors = catchAsync(async (req, res) => {
  const { bloodGroup, state, city, pincode, availability, verifiedOnly, search } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (bloodGroup) filter.bloodGroup = bloodGroup.toUpperCase();
  if (state) filter.state = new RegExp(`^${escapeRegex(state)}$`, 'i');
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (pincode) filter.pincode = pincode;
  if (availability && availability !== 'all') filter.isAvailable = availability === 'true';
  if (verifiedOnly === 'true') filter.verificationStatus = 'verified';

  if (search) {
    const matchingUsers = await User.find({
      name: new RegExp(escapeRegex(search), 'i'),
    }).select('_id');
    filter.userId = { $in: matchingUsers.map((u) => u._id) };
  }

  const [donors, total] = await Promise.all([
    Donor.find(filter)
      .select(PUBLIC_FIELDS)
      .populate('userId', 'name')
      .sort({ isAvailable: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Donor.countDocuments(filter),
  ]);

  const results = donors.map((donor) => ({
    id: donor._id,
    name: donor.userId?.name || 'BloodBridge donor',
    bloodGroup: donor.bloodGroup,
    city: donor.city,
    state: donor.state,
    pincode: donor.pincode,
    isAvailable: donor.isAvailable,
    verificationStatus: donor.verificationStatus,
    lastDonationDate: donor.lastDonationDate,
    totalDonations: donor.totalDonations,
    joinedAt: donor.createdAt,
    // Contact details delivered only through the consent-gated endpoint.
    contactAvailable: Boolean(donor.contactConsent),
  }));

  res.status(200).json({
    success: true,
    results,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/** Public, anonymised list of the most recently registered donors. */
export const recentDonors = catchAsync(async (req, res) => {
  const donors = await Donor.find()
    .select(PUBLIC_FIELDS)
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .limit(4)
    .lean();
  res.status(200).json({
    success: true,
    donors: donors.map((donor) => ({
      id: donor._id,
      name: donor.userId?.name || 'BloodBridge donor',
      bloodGroup: donor.bloodGroup,
      city: donor.city,
      state: donor.state,
      isAvailable: donor.isAvailable,
      verificationStatus: donor.verificationStatus,
      joinedAt: donor.createdAt,
    })),
  });
});

export const getDonorById = catchAsync(async (req, res) => {
  // Select explicit safe fields: `.select(PUBLIC_FIELDS + ' contactConsent')`
  // is used only to compute the contactAvailable flag; the flag itself is
  // returned, the underlying contact data comes from User via gated endpoint.
  const donor = await Donor.findById(req.params.id)
    .select(`${PUBLIC_FIELDS} contactConsent`)
    .populate('userId', 'name')
    .lean();
  if (!donor) throw notFound('Donor profile not found.');

  res.status(200).json({
    success: true,
    donor: {
      id: donor._id,
      name: donor.userId?.name || 'BloodBridge donor',
      bloodGroup: donor.bloodGroup,
      city: donor.city,
      state: donor.state,
      pincode: donor.pincode,
      isAvailable: donor.isAvailable,
      verificationStatus: donor.verificationStatus,
      lastDonationDate: donor.lastDonationDate,
      totalDonations: donor.totalDonations,
      joinedAt: donor.createdAt,
      contactAvailable: Boolean(donor.contactConsent && req.user),
    },
  });
});

export const getMyDonorProfile = catchAsync(async (req, res) => {
  const donor = await Donor.findOne({ userId: req.user._id }).populate('userId', 'name email phone');
  if (!donor) throw notFound('You do not have a donor profile yet.');
  res.status(200).json({ success: true, donor });
});

export const createDonorProfile = catchAsync(async (req, res) => {
  const existing = await Donor.findOne({ userId: req.user._id });
  if (existing) throw conflict('You already have a donor profile. Update it instead.');

  const donor = await Donor.create({
    userId: req.user._id,
    ...compact(
      pick(req.body, [
        'bloodGroup',
        'dateOfBirth',
        'gender',
        'city',
        'state',
        'pincode',
        'address',
        'lastDonationDate',
        'isAvailable',
        'contactConsent',
        'consent',
      ]),
    ),
  });
  if (req.user.role === 'requester') {
    req.user.role = 'donor';
    await req.user.save({ validateBeforeSave: false });
  }
  res.status(201).json({ success: true, message: 'Donor profile created.', donor });
});

export const updateDonorProfile = catchAsync(async (req, res) => {
  const donor = await Donor.findById(req.params.id);
  if (!donor) throw notFound('Donor profile not found.');
  const isOwner = donor.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') throw forbidden();

  const allowed = [
    'bloodGroup',
    'dateOfBirth',
    'gender',
    'city',
    'state',
    'pincode',
    'address',
    'lastDonationDate',
    'isAvailable',
    'contactConsent',
  ];
  if (req.user.role === 'admin') allowed.push('verificationStatus', 'totalDonations');
  const updates = compact(pick(req.body, allowed));
  if (updates.verificationStatus === 'verified') updates.verifiedAt = new Date();

  const updated = await Donor.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  res.status(200).json({ success: true, message: 'Donor profile updated.', donor: updated });
});

export const updateAvailability = catchAsync(async (req, res) => {
  const donor = await Donor.findOneAndUpdate(
    { userId: req.user._id },
    { isAvailable: Boolean(req.body.isAvailable) },
    { new: true, runValidators: true },
  );
  if (!donor) throw notFound('Donor profile not found.');
  res.status(200).json({
    success: true,
    message: donor.isAvailable ? 'You are marked available to donate.' : 'You are marked unavailable.',
    isAvailable: donor.isAvailable,
  });
});

/**
 * Contact details are revealed only when the donor explicitly opted in AND
 * the viewer is authenticated. Every reveal notifies the donor.
 */
export const getDonorContact = catchAsync(async (req, res) => {
  const donor = await Donor.findById(req.params.id).select('+address');
  if (!donor) throw notFound('Donor profile not found.');
  if (!donor.contactConsent) {
    throw forbidden(
      'This donor has not shared their contact details. Send a request instead.',
    );
  }
  const user = await User.findById(donor.userId).select('name email phone');
  await Notification.create({
    userId: donor.userId,
    title: 'Your contact details were viewed',
    message: `${req.user.name} viewed your contact details on BloodBridge.`,
    type: 'system',
  });
  res.status(200).json({
    success: true,
    contact: { name: user.name, phone: user.phone, email: user.email },
  });
});

export const requestContact = catchAsync(async (req, res) => {
  const donor = await Donor.findById(req.params.id).populate('userId', 'name');
  if (!donor) throw notFound('Donor profile not found.');
  await Notification.create({
    userId: donor.userId,
    title: 'A member wants to connect',
    message: `${req.user.name} requested to contact you as a ${donor.bloodGroup} donor.`,
    type: 'request',
    link: '/dashboard',
  });
  res.status(200).json({
    success: true,
    message: 'Connection request sent. The donor has been notified.',
  });
});
