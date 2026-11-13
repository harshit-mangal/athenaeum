import { z } from 'zod';

export type ReportTargetType = 'book' | 'user' | 'message';
export type ReportStatus = 'pending' | 'reviewed' | 'dismissed' | 'action_taken';

export const createReportSchema = z.object({
  targetType: z.enum(['book', 'user', 'message']),
  targetId: z.string().uuid('Invalid target UUID'),
  reason: z.string().trim().min(5, 'Reason must be at least 5 characters').max(500, 'Reason too long'),
});

export const updateReportStatusSchema = z.object({
  reportId: z.string().uuid('Invalid report UUID'),
  status: z.enum(['pending', 'reviewed', 'dismissed', 'action_taken']),
  resolutionNotes: z.string().trim().max(1000).optional(),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportStatusInput = z.infer<typeof updateReportStatusSchema>;

export interface Report {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  reviewed_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
