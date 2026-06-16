/**
 * LOG_EVENTS — Centralized application & audit event names.
 *
 * Purpose:
 * - Single registry of event names so the codebase never scatters hardcoded
 *   strings. Use these as the `event` field on log lines and audit entries to
 *   keep logs searchable and SIEM-friendly.
 */
export const LOG_EVENTS = {
  // ── Request lifecycle ────────────────────────────────────────────────
  REQUEST_STARTED: 'REQUEST_STARTED',
  REQUEST_COMPLETED: 'REQUEST_COMPLETED',

  // ── Authentication ───────────────────────────────────────────────────
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  PASSWORD_RESET: 'PASSWORD_RESET',
  TOKEN_REFRESHED: 'TOKEN_REFRESHED',

  // ── User management ──────────────────────────────────────────────────
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DELETED: 'USER_DELETED',

  // ── Scanning ─────────────────────────────────────────────────────────
  SCAN_STARTED: 'SCAN_STARTED',
  SCAN_COMPLETED: 'SCAN_COMPLETED',
  SCAN_FAILED: 'SCAN_FAILED',

  // ── Authorization & security ─────────────────────────────────────────
  AUTHORIZATION_FAILURE: 'AUTHORIZATION_FAILURE',
  RATE_LIMIT_TRIGGERED: 'RATE_LIMIT_TRIGGERED',
} as const;

export type LogEvent = (typeof LOG_EVENTS)[keyof typeof LOG_EVENTS];
