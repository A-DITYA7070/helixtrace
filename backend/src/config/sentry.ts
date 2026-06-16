/**
 * sentry.ts — Optional Sentry error-tracking integration.
 *
 * Purpose:
 * - Wire Sentry per the tech stack, but keep it entirely optional: when no
 *   SENTRY_DSN is configured the module is never loaded and the app runs normally.
 *
 * Responsibilities:
 * - initSentry(): initialise the SDK once, only when a DSN is present.
 * - captureException(): forward an error to Sentry when enabled; a no-op otherwise.
 *
 * The @sentry/node package is required lazily so a missing/uninstalled SDK never
 * blocks startup in environments that don't use it.
 */
import { createLogger } from '../shared/logging/logger';

const log = createLogger('sentry');

type SentryModule = typeof import('@sentry/node');

let sentry: SentryModule | undefined;

export function initSentry(): void {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    log.info('Sentry disabled — no SENTRY_DSN configured');
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    sentry = require('@sentry/node') as SentryModule;
    sentry.init({
      dsn,
      environment: process.env.NODE_ENV ?? 'development',
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? '0'),
    });
    log.info('Sentry initialised', { metadata: { environment: process.env.NODE_ENV } });
  } catch (err) {
    sentry = undefined;
    log.warn('Sentry initialisation failed — continuing without it', {
      metadata: { reason: err instanceof Error ? err.message : String(err) },
    });
  }
}

export function captureException(error: unknown): void {
  if (sentry) {
    sentry.captureException(error);
  }
}
