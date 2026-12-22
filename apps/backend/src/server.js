import env from './config/env.js';
import app from './app.js';
import prisma from './shared/prisma.js';
import logger from './shared/logger.js';
import { startExpirationCron } from './shared/expirationCron.js';

const expirationTask = startExpirationCron();

const server = app.listen(env.PORT, () => {
  logger.info(`MealRescue backend listening on http://localhost:${env.PORT}`, {
    environment: env.NODE_ENV,
  });
});

async function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  if (expirationTask) expirationTask.stop();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
