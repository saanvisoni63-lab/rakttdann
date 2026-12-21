import { Testimonial } from '../models/Testimonial.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { catchAsync } from '../utils/catchAsync.js';

/** Only these four fields are ever exposed publicly. */
const publicShape = (t) => ({
  id: t._id,
  name: t.name,
  role: t.role,
  quote: t.quote,
  createdAt: t.createdAt,
});

const ownerShape = (t) => ({
  ...publicShape(t),
  status: t.status,
  updatedAt: t.updatedAt,
});

/** Public feed: approved stories only, newest first, capped at 20. */
export const listTestimonials = catchAsync(async (req, res) => {
  const parsed = Number(req.query.limit);
  const limit = Number.isFinite(parsed) && parsed > 0 ? Math.min(20, Math.floor(parsed)) : 6;

  const testimonials = await Testimonial.find({ status: 'approved' })
    .select('name role quote createdAt')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.status(200).json({
    success: true,
    results: testimonials.map(publicShape),
  });
});

/** Logged-in member's own submissions, including moderation status. */
export const getMyTestimonials = catchAsync(async (req, res) => {
  const testimonials = await Testimonial.find({ userId: req.user._id })
    .select('name role quote status createdAt updatedAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({
    success: true,
    results: testimonials.map(ownerShape),
  });
});

/** Submit a story. Identity is derived from the token; client user fields are ignored. */
export const createTestimonial = catchAsync(async (req, res) => {
  const testimonial = await Testimonial.create({
    userId: req.user._id,
    name: req.user.name,
    role: req.user.role,
    quote: req.body.quote,
  });

  // Let active admins know there is something to moderate. Notification issues
  // must never turn a successful submission into an error.
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (admins.length) {
      const excerpt = testimonial.quote.length > 140
        ? `${testimonial.quote.slice(0, 140)}…`
        : testimonial.quote;
      await Notification.insertMany(
        admins.map((admin) => ({
          userId: admin._id,
          title: 'New story awaiting review',
          message: `${testimonial.name} (${testimonial.role}): ${excerpt}`,
          type: 'request',
          relatedId: testimonial._id,
          link: '/admin?tab=testimonials',
        })),
      );
    }
  } catch (error) {
    console.error('[testimonials] Could not notify administrators:', error.message);
  }

  res.status(201).json({
    success: true,
    message: 'Thank you for sharing. Your story is awaiting review.',
    testimonial: ownerShape(testimonial),
  });
});
