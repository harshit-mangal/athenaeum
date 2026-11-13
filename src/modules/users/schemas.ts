import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name cannot exceed 60 characters'),
  location: z.string().trim().max(100, 'Location cannot exceed 100 characters').nullable().optional(),
  bio: z.string().trim().max(500, 'Bio cannot exceed 500 characters').nullable().optional(),
  avatar_url: z.string().url('Invalid URL format').nullable().optional().or(z.literal('')),
});

export const updateAccountStatusSchema = z.object({
  userId: z.string().uuid('Invalid user UUID'),
  status: z.enum(['active', 'suspended', 'deactivated']),
  reason: z.string().max(255).optional(),
});

export const assignRoleSchema = z.object({
  userId: z.string().uuid('Invalid user UUID'),
  role: z.enum(['user', 'moderator', 'admin']),
});

export const heartbeatSchema = z.object({
  userId: z.string().uuid('Invalid user UUID'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateAccountStatusInput = z.infer<typeof updateAccountStatusSchema>;
export type AssignRoleInput = z.infer<typeof assignRoleSchema>;
