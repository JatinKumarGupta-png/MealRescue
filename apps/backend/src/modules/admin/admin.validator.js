import { z } from 'zod';

export const verifyOrgSchema = {
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
  body: z.object({
    status: z.enum(['VERIFIED', 'REJECTED']),
    note: z.string().trim().max(300).optional(),
  }),
};

export const listOrgsQuerySchema = {
  query: z.object({
    verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
    type: z.enum(['CANTEEN', 'RESTAURANT', 'HOSTEL', 'NGO']).optional(),
  }),
};

export const updateUserStatusSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
  body: z.object({
    isSuspended: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
};

export const resolveSafetyReportSchema = {
  params: z.object({
    id: z.string().uuid('Invalid safety report ID'),
  }),
  body: z.object({
    status: z.enum(['REVIEWED', 'RESOLVED', 'DISMISSED']),
    resolutionNote: z.string().trim().max(500).optional(),
  }),
};
