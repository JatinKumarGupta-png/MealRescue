export const COOKIE_NAMES = {
  ACCESS_TOKEN: 'mealrescue_access_token',
  REFRESH_TOKEN: 'mealrescue_refresh_token',
};

export const TOKEN_TTL = {
  ACCESS_EXPIRES_IN: '15m',
  REFRESH_EXPIRES_IN: '7d',
  ACCESS_MAX_AGE_MS: 15 * 60 * 1000,
  REFRESH_MAX_AGE_MS: 7 * 24 * 60 * 60 * 1000,
};

export const SECURITY = {
  BCRYPT_ROUNDS: 12,
  CSRF_HEADER_NAME: 'x-requested-with',
  CSRF_HEADER_VALUE: 'MealRescue',
};

export const UPLOAD_LIMITS = {
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  MAX_FOOD_IMAGES: 5,
  FOOD_IMAGE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  VERIFICATION_DOC_MIME_TYPES: ['application/pdf', 'image/jpeg', 'image/png'],
};

export const USER_ROLES = {
  DONOR: 'DONOR',
  NGO: 'NGO',
  VOLUNTEER: 'VOLUNTEER',
  ADMIN: 'ADMIN',
};

export const LISTING_TRANSITIONS = {
  AVAILABLE: ['RESERVED', 'EXPIRED', 'CANCELLED'],
  RESERVED: ['PICKED_UP', 'AVAILABLE', 'CANCELLED'],
  PICKED_UP: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  EXPIRED: [],
  CANCELLED: [],
};

export const REQUEST_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
};

export const PICKUP_TRANSITIONS = {
  ASSIGNED: ['PICKED_UP', 'FAILED', 'CANCELLED'],
  PICKED_UP: ['DELIVERED', 'FAILED', 'CANCELLED'],
  DELIVERED: [],
  FAILED: [],
  CANCELLED: [],
};
