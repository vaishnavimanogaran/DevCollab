import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as inbox from '../services/notificationInbox.service.js';

export const list = asyncHandler(async (req, res) => {
  const data = await inbox.listNotifications(req.user._id, req.query.limit);
  sendSuccess(res, data);
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await inbox.markNotificationRead(
    req.user._id,
    req.params.notificationId,
  );
  sendSuccess(res, { notification }, 'Notification marked as read');
});

export const markAllRead = asyncHandler(async (req, res) => {
  await inbox.markAllNotificationsRead(req.user._id);
  sendSuccess(res, null, 'Notifications marked as read');
});
