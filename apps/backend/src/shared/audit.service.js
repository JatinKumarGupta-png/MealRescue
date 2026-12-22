import prisma from './prisma.js';

export async function recordAuditLog(
  { actorId = null, action, entityType, entityId, metadata = null, ipAddress = null },
  tx = prisma
) {
  return tx.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: String(entityId),
      metadata,
      ipAddress,
    },
  });
}

export default recordAuditLog;
