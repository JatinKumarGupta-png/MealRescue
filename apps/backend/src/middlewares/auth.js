import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { COOKIE_NAMES } from '../config/constants.js';
import prisma from '../shared/prisma.js';
import ApiError from '../utils/ApiError.js';

async function loadAuthenticatedUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      isSuspended: true,
      createdAt: true,
      memberships: {
        select: {
          id: true,
          organizationId: true,
          memberRole: true,
          organization: {
            select: {
              id: true,
              name: true,
              type: true,
              verificationStatus: true,
              isAvailable: true,
              capacityMeals: true,
              latitude: true,
              longitude: true,
              city: true,
              address: true,
            },
          },
        },
      },
      volunteerProfile: true,
    },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Authentication required: account not found or inactive');
  }

  if (user.isSuspended) {
    throw new ApiError(403, 'Account is suspended. Contact platform administrator.');
  }

  return user;
}

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN];
    if (!token) {
      return next(new ApiError(401, 'Authentication required'));
    }

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    req.user = await loadAuthenticatedUser(decoded.sub);
    return next();
  } catch (err) {
    if (err instanceof ApiError) {
      return next(err);
    }
    return next(new ApiError(401, 'Invalid or expired access token'));
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN];
    if (!token) return next();

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    req.user = await loadAuthenticatedUser(decoded.sub);
    return next();
  } catch {
    return next();
  }
}

export default authenticate;
