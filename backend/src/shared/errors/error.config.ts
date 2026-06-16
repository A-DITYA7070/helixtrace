/**
 * error.config.ts — Environment-driven error verbosity configuration.
 *
 * Purpose:
 * - Controls how much internal detail the global error handler writes to the logs,
 *   without any code changes — adjust ERROR_DETAIL_LEVEL in the environment.
 *
 * Responsibilities:
 * - Resolve ERROR_DETAIL_LEVEL (minimal | standard | verbose) with a sensible
 *   environment-based default.
 *
 * Note: this never affects client responses. Client error bodies are always
 * user-safe regardless of detail level — verbosity governs logging only.
 *   minimal  — error code, status, internal message, stack, cause summary.
 *   standard — the above + request context (method, path).
 *   verbose  — the above + full recursive cause chain + diagnostic metadata.
 */

/** Error verbosity level applied to internal logging. */
export type ErrorDetailLevel = 'minimal' | 'standard' | 'verbose';

export interface ErrorConfig {
  detailLevel: ErrorDetailLevel;
}

const VALID_LEVELS: readonly ErrorDetailLevel[] = ['minimal', 'standard', 'verbose'];

export function loadErrorConfig(): ErrorConfig {
  const env = process.env.NODE_ENV ?? 'development';
  const fallback: ErrorDetailLevel = env === 'production' ? 'standard' : 'verbose';

  const raw = (process.env.ERROR_DETAIL_LEVEL ?? fallback).trim().toLowerCase() as ErrorDetailLevel;
  const detailLevel = VALID_LEVELS.includes(raw) ? raw : fallback;

  return { detailLevel };
}

// Resolved once at module load and shared across the error framework.
export const errorConfig: ErrorConfig = loadErrorConfig();
