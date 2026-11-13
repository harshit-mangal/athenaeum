import type { SupabaseClient } from '@supabase/supabase-js';
import { CreateReportInput, UpdateReportStatusInput, Report, createReportSchema, updateReportStatusSchema } from '../types';
import { Result, ok, fail } from '@/modules/common/result';
import { validate } from '@/modules/common/validation';

/**
 * Submits a report against a book, user, or message for moderator review.
 */
export async function submitReport(
  supabase: SupabaseClient,
  reporterId: string,
  input: CreateReportInput
): Promise<Result<Report>> {
  const validation = validate(createReportSchema, input);
  if (!validation.success) {
    return validation;
  }

  try {
    const { data, error } = await supabase
      .from('reports')
      .insert({
        reporter_id: reporterId,
        target_type: input.targetType,
        target_id: input.targetId,
        reason: input.reason.trim(),
      })
      .select('*')
      .single();

    if (error) {
      return fail(error.message);
    }

    return ok(data as Report);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to submit report');
  }
}

/**
 * Lists pending or flagged reports. Restricted to moderators and admins via RLS.
 */
export async function listReports(
  supabase: SupabaseClient,
  statusFilter?: string,
  limit: number = 50
): Promise<Result<Report[]>> {
  try {
    let query = supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;

    if (error) {
      return ok([]);
    }

    return ok((data as Report[]) ?? []);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to list reports');
  }
}

/**
 * Resolves or dismisses a report. Restricted to moderators and admins.
 */
export async function resolveReport(
  supabase: SupabaseClient,
  reviewerId: string,
  input: UpdateReportStatusInput
): Promise<Result<Report>> {
  const validation = validate(updateReportStatusSchema, input);
  if (!validation.success) {
    return validation;
  }

  try {
    const { data, error } = await supabase
      .from('reports')
      .update({
        status: input.status,
        reviewed_by: reviewerId,
        resolution_notes: input.resolutionNotes?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.reportId)
      .select('*')
      .single();

    if (error) {
      return fail(error.message);
    }

    return ok(data as Report);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update report status');
  }
}
