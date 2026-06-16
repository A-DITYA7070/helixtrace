/**
 * validate.ts — Small, dependency-free validation helpers.
 *
 * Each helper throws a ValidationError (→ 400 with field metadata) on bad input,
 * keeping per-module validators terse. Centralized here for reuse.
 */
import { ValidationError } from '../errors/ValidationError';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object', {
      userMessage: 'Invalid request body.',
    });
  }
  return body as Record<string, unknown>;
}

export function requireString(
  obj: Record<string, unknown>,
  field: string,
  opts: { min?: number; max?: number } = {},
): string {
  const value = obj[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`Field "${field}" is required and must be a non-empty string`, {
      metadata: { field },
    });
  }
  if (opts.min !== undefined && value.length < opts.min) {
    throw new ValidationError(`Field "${field}" must be at least ${opts.min} characters`, {
      metadata: { field, min: opts.min },
    });
  }
  if (opts.max !== undefined && value.length > opts.max) {
    throw new ValidationError(`Field "${field}" must be at most ${opts.max} characters`, {
      metadata: { field, max: opts.max },
    });
  }
  return value;
}

export function optionalString(
  obj: Record<string, unknown>,
  field: string,
  opts: { max?: number } = {},
): string | undefined {
  const value = obj[field];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new ValidationError(`Field "${field}" must be a string`, { metadata: { field } });
  }
  if (opts.max !== undefined && value.length > opts.max) {
    throw new ValidationError(`Field "${field}" must be at most ${opts.max} characters`, {
      metadata: { field, max: opts.max },
    });
  }
  return value;
}

export function requireEmail(obj: Record<string, unknown>, field: string): string {
  const value = requireString(obj, field, { max: 255 });
  if (!EMAIL_RE.test(value)) {
    throw new ValidationError(`Field "${field}" must be a valid email address`, {
      metadata: { field },
    });
  }
  return value.toLowerCase();
}

export function optionalMetadata(
  obj: Record<string, unknown>,
  field = 'metadata',
): Record<string, unknown> | undefined {
  const value = obj[field];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(`Field "${field}" must be a JSON object`, { metadata: { field } });
  }
  return value as Record<string, unknown>;
}

export function parsePagination(query: Record<string, unknown>): { limit: number; offset: number } {
  const rawLimit = Number(query.limit);
  const rawOffset = Number(query.offset);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100) : 20;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;
  return { limit, offset };
}
