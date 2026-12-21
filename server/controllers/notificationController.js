import { Notification } from '../models/Notification.js';
import { catchAsync } from '../utils/catchAsync.js';
import { notFound } from '../utils/AppError.js';

export const getNotifications = catchAsync(async (req, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);
  res.status(200).json({
    success: true,
    notifications: notifications.map((n) => ({ ...n, id: n._id })),
    unreadCount,
  });
});

export const markAsRead = catchAsync(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true },
  );
  if (!notification) throw notFound('Notification not found.');
  res.status(200).json({ success: true, notification });
});

export const markAllAsRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});
