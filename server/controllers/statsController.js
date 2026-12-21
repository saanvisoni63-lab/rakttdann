import { Donor } from '../models/Donor.js';
import { BloodRequest } from '../models/BloodRequest.js';
import { User } from '../models/User.js';
import { catchAsync } from '../utils/catchAsync.js';

const pickNumber = (obj, keys) => {
  for (const key of keys) {
    const value = key.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
    const num = Number(value);
    if (Number.isFinite(num) && num >= 0) return num;
  }
  return null;
};

const fetchExternalStats = async () => {
  const url = process.env.ANALYTICS_SOURCE_URL;
  if (!url) return null;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Analytics source responded ${response.status}`);
  const payload = await response.json();
  const root = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const stats = {
    registeredDonors: pickNumber(root, ['registeredDonors', 'donors', 'totalDonors', 'metrics.registeredDonors']),
    bloodRequests: pickNumber(root, ['bloodRequests', 'requests', 'totalRequests', 'metrics.bloodRequests']),
    livesConnected: pickNumber(root, ['livesConnected', 'connections', 'fulfilledRequests', 'metrics.livesConnected']),
    successfulDonations: pickNumber(root, ['successfulDonations', 'donations', 'unitsFulfilled', 'metrics.successfulDonations']),
  };
  const hasAny = Object.values(stats).some((v) => v !== null);
  if (!hasAny) return null;
  return {
    stats,
    source: { type: 'external', url },
  };
};

/** Public counters for the landing page, derived from real data. */
export const getStats = catchAsync(async (req, res) => {
  let external = null;
  try {
    external = await fetchExternalStats();
  } catch (error) {
    // Fall back to database analytics when the external source is unavailable.
    console.warn('[stats] External analytics source unavailable:', error.message);
  }

  const [registeredDonors, bloodRequests, connections, donationAggregate, verifiedDonors, totalUsers, availability] =
    await Promise.all([
      Donor.countDocuments(),
      BloodRequest.countDocuments(),
      BloodRequest.countDocuments({ status: { $in: ['contacted', 'fulfilled'] } }),
      BloodRequest.aggregate([
        { $match: { status: 'fulfilled' } },
        { $group: { _id: null, units: { $sum: '$unitsRequired' }, count: { $sum: 1 } } },
      ]),
      Donor.countDocuments({ verificationStatus: 'verified' }),
      User.countDocuments(),
      Donor.aggregate([{ $group: { _id: '$bloodGroup', count: { $sum: 1 } } }]),
    ]);

  const dbStats = {
    registeredDonors,
    bloodRequests,
    livesConnected: connections,
    successfulDonations: donationAggregate[0]?.units || 0,
    verifiedDonors,
    totalUsers,
  };

  const mergedStats = {
    ...dbStats,
    ...(external?.stats
      ? Object.fromEntries(Object.entries(external.stats).filter(([, value]) => value !== null))
      : {}),
  };

  res.status(200).json({
    success: true,
    stats: mergedStats,
    availabilityByGroup: Object.fromEntries(availability.map((a) => [a._id, a.count])),
    meta: {
      source: external?.source?.type || 'database',
      generatedAt: new Date().toISOString(),
    },
  });
});
