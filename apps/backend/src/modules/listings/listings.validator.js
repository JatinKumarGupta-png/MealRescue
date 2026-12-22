import { z } from 'zod';

const booleanFromForm = z.preprocess((val) => {
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true' || val === '1') return true;
    if (val.toLowerCase() === 'false' || val === '0') return false;
  }
  return val;
}, z.boolean());

export const listingIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid listing ID'),
  }),
};

export const createListingSchema = {
  body: z.object({
    donorOrgId: z.string().uuid('Invalid donor organization ID').optional(),
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
    description: z.string().trim().max(1000).optional(),
    category: z.enum(['COOKED_MEALS', 'PACKAGED', 'BAKERY', 'PRODUCE', 'BEVERAGES', 'OTHER']),
    quantity: z.coerce.number().positive('Quantity must be greater than 0'),
    unit: z.enum(['KG', 'TRAYS', 'BOXES', 'PORTIONS', 'LITERS']),
    estimatedMeals: z.coerce.number().int().positive('Estimated meals must be at least 1').max(50000),
    preparedAt: z.coerce.date(),
    pickupDeadline: z.coerce.date(),
    storageInstructions: z.string().trim().min(3, 'Storage instructions are required').max(500),
    allergenInfo: z.string().trim().max(300).optional(),
    donorConfirmedSafety: booleanFromForm,
    pickupAddress: z.string().trim().min(5, 'Pickup address is required').max(300),
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
  }),
};

export const updateListingSchema = {
  params: z.object({
    id: z.string().uuid('Invalid listing ID'),
  }),
  body: z.object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().max(1000).optional().nullable(),
    category: z
      .enum(['COOKED_MEALS', 'PACKAGED', 'BAKERY', 'PRODUCE', 'BEVERAGES', 'OTHER'])
      .optional(),
    quantity: z.coerce.number().positive().optional(),
    unit: z.enum(['KG', 'TRAYS', 'BOXES', 'PORTIONS', 'LITERS']).optional(),
    estimatedMeals: z.coerce.number().int().positive().max(50000).optional(),
    pickupDeadline: z.coerce.date().optional(),
    storageInstructions: z.string().trim().min(3).max(500).optional(),
    allergenInfo: z.string().trim().max(300).optional().nullable(),
    pickupAddress: z.string().trim().min(5).max(300).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
  }),
};

export const listListingsQuerySchema = {
  query: z.object({
    search: z.string().trim().optional(),
    category: z
      .enum(['COOKED_MEALS', 'PACKAGED', 'BAKERY', 'PRODUCE', 'BEVERAGES', 'OTHER'])
      .optional(),
    status: z
      .enum(['AVAILABLE', 'RESERVED', 'PICKED_UP', 'DELIVERED', 'EXPIRED', 'CANCELLED', 'ALL'])
      .optional(),
    city: z.string().trim().optional(),
    minMeals: z.coerce.number().int().positive().optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    maxDistanceKm: z.coerce.number().positive().optional(),
  }),
};

export const createSafetyReportSchema = {
  params: z.object({
    id: z.string().uuid('Invalid listing ID'),
  }),
  body: z.object({
    reason: z.string().trim().min(5, 'Reason must be at least 5 characters').max(200),
    details: z.string().trim().max(1000).optional(),
  }),
};
