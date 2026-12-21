import { BloodRequest, REQUEST_STATUSES } from '../models/BloodRequest.js';
import { Donor } from '../models/Donor.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError, forbidden, notFound } from '../utils/AppError.js';
import { pick, compact } from '../utils/pick.js';

const parsePagination = (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 6));
  return { page, limit, skip: (page - 1) * limit };
};

const EDITABLE_FIELDS = [
  'patientName',
  'bloodGroup',
  'unitsRequired',
  'hospitalName',
  'city',
  'state',
  'pincode',
  'requiredDate',
  'contactPerson',
  'contactNumber',
  'emergencyLevel',
  'additionalInformation',
];

export const createRequest = catchAsync(async (req, res) => {
  const data = compact(pick(req.body, EDITABLE_FIELDS));
  const bloodRequest = await BloodRequest.create({ ...data, requesterId: req.user._id });

  // Notify available donors whose blood group (and ideally city) matches.
  const matchingDonors = await Donor.find({
    bloodGroup: bloodRequest.bloodGroup,
    isAvailable: true,
    $or: [
      { city: bloodRequest.city },
      { state: bloodRequest.state },
      { pincode: bloodRequest.pincode },
    ],
  })
    .select('userId')
    .limit(100)
    .lean();

  if (matchingDonors.length) {
    await Notification.create(
      matchingDonors.map((donor) => ({
        userId: donor.userId,
        title: `${bloodRequest.bloodGroup} blood needed nearby`,
        message: `${bloodRequest.unitsRequired} unit(s) required at ${bloodRequest.hospitalName}, ${bloodRequest.city}.`,
        type: 'request',
        relatedId: bloodRequest._id,
        link: `/requests/${bloodRequest._id}`,
      })),
    );
  }

  await Notification.create({
    userId: req.user._id,
    title: 'Blood request submitted',
    message: `Your request ${bloodRequest.requestId} is now live. Track it from your dashboard.`,
    type: 'success',
    relatedId: bloodRequest._id,
    link: `/requests/${bloodRequest._id}`,
  });

  res.status(201).json({
    success: true,
    message: 'Blood request submitted. Matching donors have been notified.',
    request: bloodRequest,
    trackingId: bloodRequest.requestId,
  });
});

/**
 * Lists requests with role-aware visibility:
 *  - admin: everything
 *  - requester: their own requests (scope=received also shows matching requests)
 *  - donor: their own requests + open requests matching their blood group/location
 */
export const getRequests = catchAsync(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { status, bloodGroup, city, scope = 'mine' } = req.query;
  const conditions = {};

  if (status) conditions.status = status;
  if (bloodGroup) conditions.bloodGroup = bloodGroup.toUpperCase();
  if (city) conditions.city = new RegExp(`^${String(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

  let finalFilter;

  if (req.user.role === 'admin' && scope === 'all') {
    finalFilter = conditions;
  } else if (scope === 'received') {
    const donor = await Donor.findOne({ userId: req.user._id });
    const or = [{ requesterId: req.user._id }];
    if (donor) {
      or.push({
        status: 'pending',
        bloodGroup: donor.bloodGroup,
        $or: [{ city: donor.city }, { state: donor.state }, { pincode: donor.pincode }],
      });
    }
    finalFilter = { ...conditions, $or: or };
  } else {
    finalFilter = { ...conditions, requesterId: req.user?._id };
  }

  const [requests, total] = await Promise.all([
    BloodRequest.find(finalFilter)
      .populate('requesterId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BloodRequest.countDocuments(finalFilter),
  ]);

  const shaped = requests.map((request) => {
    const isOwner =
      req.user && request.requesterId?._id?.toString() === req.user._id.toString();
    const visibleToDonor = req.user?.role === 'donor' && scope === 'received' && !isOwner;
    const base = {
      id: request._id,
      requestId: request.requestId,
      patientName: request.patientName,
      bloodGroup: request.bloodGroup,
      unitsRequired: request.unitsRequired,
      hospitalName: request.hospitalName,
      city: request.city,
      state: request.state,
      requiredDate: request.requiredDate,
      emergencyLevel: request.emergencyLevel,
      status: request.status,
      createdAt: request.createdAt,
      requesterName: request.requesterId?.name,
      statusHistory: request.statusHistory?.slice(-3),
    };
    if (isOwner || req.user?.role === 'admin' || visibleToDonor) {
      base.contactPerson = request.contactPerson;
      base.contactNumber = request.contactNumber;
      base.additionalInformation = request.additionalInformation;
      base.pincode = request.pincode;
    }
    base.isOwner = Boolean(isOwner);
    return base;
  });

  res.status(200).json({
    success: true,
    results: shaped,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/** Public, deliberately limited tracking endpoint. */
export const trackRequest = catchAsync(async (req, res) => {
  const request = await BloodRequest.findOne({ requestId: req.params.requestId.toUpperCase() })
    .select('requestId bloodGroup unitsRequired hospitalName city state emergencyLevel status requiredDate createdAt statusHistory')
    .lean();
  if (!request) throw notFound('No request found with that tracking ID.');
  res.status(200).json({
    success: true,
    request: {
      ...request,
      id: request._id,
      statusHistory: (request.statusHistory || []).map(({ status, at }) => ({ status, at })),
    },
  });
});

export const getRequestById = catchAsync(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id).populate('requesterId', 'name');
  if (!request) throw notFound('Blood request not found.');
  const isOwner = request.requesterId._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    // Donors with a matching group may see the request details needed to help.
    const donor = await Donor.findOne({ userId: req.user._id });
    const matches =
      donor &&
      request.status === 'pending' &&
      request.bloodGroup === donor.bloodGroup &&
      [donor.city, donor.state, donor.pincode].some(
        (v) => v && [request.city, request.state, request.pincode].includes(v),
      );
    if (!matches) throw forbidden('You cannot view the details of this request.');
  }
  res.status(200).json({ success: true, request });
});

export const updateRequestStatus = catchAsync(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) throw notFound('Blood request not found.');
  const isOwner = request.requesterId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') throw forbidden();

  const { status, note } = req.body;
  if (!REQUEST_STATUSES.includes(status)) {
    throw new AppError(`Status must be one of: ${REQUEST_STATUSES.join(', ')}`, 400);
  }
  // Requesters may only cancel or mark their own request fulfilled.
  if (!isOwner && req.user.role !== 'admin') throw forbidden();
  if (req.user.role !== 'admin' && !['cancelled', 'fulfilled'].includes(status)) {
    throw forbidden('Only an administrator can change a request to this status.');
  }

  request.changeStatus(status, req.user._id, note);
  await request.save();

  await Notification.create({
    userId: request.requesterId,
    title: `Request ${request.requestId} updated`,
    message: `Your request status is now "${status}".`,
    type: status === 'fulfilled' ? 'success' : 'info',
    relatedId: request._id,
    link: `/requests/${request._id}`,
  });

  res.status(200).json({ success: true, message: 'Request status updated.', request });
});

export const updateRequest = catchAsync(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) throw notFound('Blood request not found.');
  const isOwner = request.requesterId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') throw forbidden();
  if (request.status !== 'pending') {
    throw new AppError('Only pending requests can be edited.', 400);
  }
  Object.assign(request, compact(pick(req.body, EDITABLE_FIELDS)));
  await request.save();
  res.status(200).json({ success: true, message: 'Request updated.', request });
});

export const getPublicRequests = catchAsync(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [requests, total] = await Promise.all([
    BloodRequest.find({ status: 'pending' })
      .select('requestId bloodGroup unitsRequired city state emergencyLevel requiredDate createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BloodRequest.countDocuments({ status: 'pending' }),
  ]);
  res.status(200).json({
    success: true,
    results: requests.map((r) => ({ ...r, id: r._id })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});
