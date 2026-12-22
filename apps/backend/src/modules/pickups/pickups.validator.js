import { z } from 'zod';

export const pickupIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid pickup assignment ID'),
  }),
};

export const assignPickupSchema = {
  body: z.object({
    rescueRequestId: z.string().uuid('Invalid rescue request ID'),
    volunteerId: z.string().uuid('Invalid volunteer user ID'),
  }),
};

export const updatePickupStatusSchema = {
  params: z.object({
    id: z.string().uuid('Invalid pickup assignment ID'),
  }),
  body: z.object({
    status: z.enum(['PICKED_UP', 'DELIVERED', 'FAILED', 'CANCELLED']),
    failureReason: z.string().trim().max(500).optional(),
    deliveryNotes: z.string().trim().max(500).optional(),
  }),
};
