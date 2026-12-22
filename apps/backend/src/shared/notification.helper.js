import prisma from './prisma.js';

export async function createNotification(
  { userId, type, title, message, metadata = null },
  tx = prisma
) {
  return tx.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      metadata,
    },
  });
}

export async function notifyOrganizationMembers(
  organizationId,
  { type, title, message, metadata = null },
  tx = prisma
) {
  const members = await tx.organizationMember.findMany({
    where: { organizationId },
    select: { userId: true },
  });

  if (members.length === 0) return [];

  await tx.notification.createMany({
    data: members.map((m) => ({
      userId: m.userId,
      type,
      title,
      message,
      metadata,
    })),
  });

  return members.map((m) => m.userId);
}
