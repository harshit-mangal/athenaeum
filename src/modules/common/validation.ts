import { z } from 'zod';
import { Result, ok, fail } from './result';

/**
 * Validates input data against a Zod schema and returns a structured Result.
 */
export function validate<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): Result<T, string> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    // Format the first issue or list of issues clearly
    const errorMessages = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'field'}: ${issue.message}`)
      .join('; ');
    return fail(errorMessages);
  }
  return ok(parsed.data);
}
