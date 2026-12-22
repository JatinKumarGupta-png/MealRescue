import { z } from 'zod';

export const updateMeSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().min(7).max(20).optional().nullable(),
  }),
};

export const upsertVolunteerProfileSchema = {
  body: z.object({
    vehicleType: z.enum(['BIKE', 'SCOOTER', 'CAR', 'VAN', 'CYCLE', 'ON_FOOT']),
    maxCapacityKg: z.coerce.number().positive().max(2000),
    isAvailable: z.boolean().default(true),
    organizationId: z.string().uuid().optional().nullable(),
    currentLat: z.coerce.number().min(-90).max(90).optional().nullable(),
    currentLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  }),
};
