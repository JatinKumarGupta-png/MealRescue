import cron from 'node-cron';
import prisma from './prisma.js';
import env from '../config/env.js';
import logger from './logger.js';

export async function expireOverdueListings() {
  const result = await prisma.foodListing.updateMany({
    where: {
      status: 'AVAILABLE',
      pickupDeadline: { lt: new Date() },
    },
    data: {
      status: 'EXPIRED',
    },
  });
  return result.count;
}

export function startExpirationCron() {
  if (env.NODE_ENV === 'test') {
    return null;
  }

  const task = cron.schedule('*/5 * * * *', async () => {
    try {
      const count = await expireOverdueListings();
      if (count > 0) {
        logger.info('Expired overdue food listings', { count });
      }
    } catch (err) {
      logger.error('Expiration cron job failed', { message: err?.message });
    }
  });

  return task;
}
