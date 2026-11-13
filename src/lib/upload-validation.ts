import { Result, ok, fail } from '@/modules/common/result';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ValidatedFile {
  name: string;
  size: number;
  type: string;
  sanitizedFilename: string;
}

/**
 * Validates image upload constraints server-side:
 * - Enforces allowed MIME types (JPEG, PNG, WebP)
 * - Restricts file size to max 5MB
 * - Sanitizes filename against path traversal attacks
 */
export function validateImageUpload(file: {
  name: string;
  size: number;
  type: string;
}): Result<ValidatedFile> {
  if (!file || !file.name) {
    return fail('File information is missing.');
  }

  // File size validation
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return fail(`File size exceeds 5MB limit (${(file.size / (1024 * 1024)).toFixed(2)}MB).`);
  }

  if (file.size <= 0) {
    return fail('File is empty.');
  }

  // MIME type validation
  const lowerType = file.type.toLowerCase().trim();
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(lowerType)) {
    return fail(`Invalid file type (${file.type}). Allowed types: JPG, PNG, WebP.`);
  }

  // Filename sanitation (strip path traversal characters ../ or ..\)
  const baseName = file.name.replace(/^.*[\\/]/, '');
  const cleanExt = baseName.split('.').pop()?.toLowerCase() || 'jpg';
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];

  if (!allowedExtensions.includes(cleanExt)) {
    return fail(`Invalid file extension (.${cleanExt}). Allowed: .jpg, .png, .webp`);
  }

  const sanitizedFilename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${cleanExt}`;

  return ok({
    name: file.name,
    size: file.size,
    type: lowerType,
    sanitizedFilename,
  });
}
