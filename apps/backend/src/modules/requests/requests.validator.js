import { z } from 'zod';

export const requestIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid rescue request ID'),
  }),
};

export const createRescueRequestSchema = {
  body: z.object({
    listingId: z.string().uuid('Invalid listing ID'),
    ngoOrgId: z.string().uuid('Invalid NGO organization ID').optional(),
    note: z.string().trim().max(500).optional(),
  }),
};
