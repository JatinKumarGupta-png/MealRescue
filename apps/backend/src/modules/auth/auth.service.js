import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../../config/env.js';
import { COOKIE_NAMES, SECURITY, TOKEN_TTL, USER_ROLES } from '../../config/constants.js';
import prisma from '../../shared/prisma.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import ApiError from '../../utils/ApiError.js';

export function buildCookieOptions(maxAge, nodeEnv = env.NODE_ENV) {
  const isProd = nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function issueTokens(user) {
  const payload = { sub: user.id, role: user.role };
  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: TOKEN_TTL.ACCESS_EXPIRES_IN,
  });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: TOKEN_TTL.REFRESH_EXPIRES_IN,
  });
  return { accessToken, refreshToken };
}

export function setAuthCookies(res, tokens) {
  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, buildCookieOptions(TOKEN_TTL.ACCESS_MAX_AGE_MS));
  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, buildCookieOptions(TOKEN_TTL.REFRESH_MAX_AGE_MS));
}

export function clearAuthCookies(res) {
  const base = buildCookieOptions();
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, base);
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, base);
}

function sanitizeUser(user) {
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  return safeUser;
}

export async function registerUser({ email, password, name, phone, role }, ipAddress = null) {
  if (role === USER_ROLES.ADMIN) {
    throw new ApiError(403, 'Admin self-registration is strictly forbidden');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SECURITY.BCRYPT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      phone: phone || null,
      role,
    },
    include: {
      memberships: {
        include: { organization: true },
      },
      volunteerProfile: true,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user.id,
    metadata: { role: user.role },
    ipAddress,
  });

  const tokens = issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}

export async function loginUser({ email, password }, ipAddress = null) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      memberships: {
        include: { organization: true },
      },
      volunteerProfile: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated');
  }

  if (user.isSuspended) {
    throw new ApiError(403, 'Account is suspended. Please contact administrator.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  await recordAuditLog({
    actorId: user.id,
    action: 'USER_LOGGED_IN',
    entityType: 'User',
    entityId: user.id,
    ipAddress,
  });

  const tokens = issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: {
      memberships: {
        include: { organization: true },
      },
      volunteerProfile: true,
    },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or inactive');
  }

  if (user.isSuspended) {
    throw new ApiError(403, 'Account is suspended');
  }

  const tokens = issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}
