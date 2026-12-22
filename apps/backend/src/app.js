import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import { SECURITY } from './config/constants.js';
import { requestLogger } from './shared/logger.js';
import { apiRateLimiter } from './middlewares/rateLimit.js';
import { csrfProtection } from './middlewares/csrf.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import organizationsRoutes from './modules/organizations/organizations.routes.js';
import listingsRoutes from './modules/listings/listings.routes.js';
import matchingRoutes from './modules/matching/matching.routes.js';
import requestsRoutes from './modules/requests/requests.routes.js';
import pickupsRoutes from './modules/pickups/pickups.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import impactRoutes from './modules/impact/impact.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/+$/, '');
      if (env.ALLOWED_ORIGINS.has(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', SECURITY.CSRF_HEADER_NAME],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(requestLogger);
app.use('/uploads', express.static(uploadsDir));

app.use('/api/v1', apiRateLimiter);
app.use('/api/v1', csrfProtection);

app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/organizations', organizationsRoutes);
app.use('/api/v1/listings', listingsRoutes);
app.use('/api/v1/matching', matchingRoutes);
app.use('/api/v1/requests', requestsRoutes);
app.use('/api/v1/pickups', pickupsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/impact', impactRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
