import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

export async function listNotifications(userId, limitValue) {
  const limit = Math.min(Math.max(Number(limitValue) || 30, 1), 100);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: userId })
      .populate('actor', 'name avatar')
      .populate('project', 'name')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);
  return { notifications, unreadCount };
}

export async function markNotificationRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true, readAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() },
  );
}
