import { z } from 'zod';

export const orgIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
};

export const createOrgSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    type: z.enum(['CANTEEN', 'RESTAURANT', 'HOSTEL', 'NGO']),
    description: z.string().trim().max(500).optional(),
    address: z.string().trim().min(5).max(300),
    city: z.string().trim().min(2).max(80),
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
    contactPhone: z.string().trim().min(7).max(20),
    capacityMeals: z.coerce.number().int().positive().max(10000).optional().nullable(),
    isAvailable: z.boolean().optional(),
  }),
};

export const updateOrgSchema = {
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).optional().nullable(),
    address: z.string().trim().min(5).max(300).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    capacityMeals: z.coerce.number().int().positive().max(10000).optional().nullable(),
    isAvailable: z.boolean().optional(),
  }),
};

export const addMemberSchema = {
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    memberRole: z.enum(['MANAGER', 'STAFF']).default('STAFF'),
  }),
};

export const geocodeQuerySchema = {
  query: z.object({
    q: z.string().trim().min(3, 'Query must be at least 3 characters'),
  }),
};
