import prisma from '../../shared/prisma.js';
import ApiError from '../../utils/ApiError.js';

export async function listNotifications(userId) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead(id, userId) {
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Notification not found');
  }
  if (existing.userId !== userId) {
    throw new ApiError(403, 'Forbidden: cannot modify another user notification');
  }

  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead(userId) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return result.count;
}
