/**
 * logging.config.ts — Environment-driven logging configuration.
 *
 * Purpose:
 * - Single source of truth for log level, output sink, and storage paths.
 * - Behaviour differs by environment via DEFAULTS only; every value is overridable
 *   through environment variables. No environment behaviour is hardcoded.
 *
 * Responsibilities:
 * - Resolve the active log level (TRACE..ERROR), the destination sink, the on-disk
 *   log directory + file names, and the detailed-error and pretty-print toggles.
 * - Guarantee that TRACE and DEBUG are disabled in production by default.
 */

import path from 'node:path';

function optionalEnv(key: string, fallback: string): string {
  const raw = process.env[key];
  return raw && raw.trim() !== '' ? raw.trim() : fallback;
}

function optionalEnvBool(key: string, fallback: boolean): boolean {
  const raw = process.env[key];
  if (raw === undefined || raw.trim() === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw.trim().toLowerCase());
}

/** Severity levels, ordered low → high. */
export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error';

/**
 * Output sink. `file`/`console` are handled natively; cloudwatch/elk/datadog are
 * fed by emitting structured JSON to stdout for an external collector to ship.
 */
export type LogSink = 'console' | 'file' | 'cloudwatch' | 'elk' | 'datadog';

const VALID_LEVELS: readonly LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error'];

export interface LoggingConfig {
  /** Active environment name (development | test | production | ...). */
  env: string;
  /** Resolved minimum level emitted to the application log. */
  level: LogLevel;
  /** Configured sink hint (drives collector strategy in production). */
  sink: LogSink;
  /** Emit human-readable lines to stdout. */
  toConsole: boolean;
  /** Emit structured JSON to the flat log files under `dir`. */
  toFile: boolean;
  /** Pretty-print console output (development DX). JSON when false. */
  pretty: boolean;
  /** Include full stack traces / root-cause detail in logs (internal only). */
  detailedErrors: boolean;
  /** Absolute path to the log directory. */
  dir: string;
  /** Resolved absolute paths for each flat-file stream. */
  files: {
    application: string;
    audit: string;
    error: string;
  };
}

function resolveLevel(isProd: boolean): LogLevel {
  const requested = optionalEnv('LOG_LEVEL', isProd ? 'info' : 'trace').toLowerCase() as LogLevel;
  const level = VALID_LEVELS.includes(requested) ? requested : isProd ? 'info' : 'trace';

  // Production safeguard: TRACE and DEBUG are disabled in production regardless of
  // an explicit override, to prevent accidental leakage of verbose internal state.
  if (isProd && (level === 'trace' || level === 'debug')) return 'info';
  return level;
}

export function loadLoggingConfig(): LoggingConfig {
  const env = optionalEnv('NODE_ENV', 'development');
  const isProd = env === 'production';

  const sink = optionalEnv('LOG_SINK', isProd ? 'console' : 'file') as LogSink;
  const dir = path.resolve(optionalEnv('LOG_DIR', path.join(process.cwd(), 'logs')));

  return {
    env,
    level: resolveLevel(isProd),
    sink,
    // Non-file sinks (cloudwatch/elk/datadog) ship via stdout, so console stays on.
    toConsole: optionalEnvBool('LOG_TO_CONSOLE', !isProd || sink !== 'file'),
    toFile: optionalEnvBool('LOG_TO_FILE', !isProd || sink === 'file'),
    pretty: optionalEnvBool('LOG_PRETTY', !isProd),
    detailedErrors: optionalEnvBool('LOG_DETAILED_ERRORS', !isProd),
    dir,
    files: {
      application: path.join(dir, optionalEnv('LOG_FILE_APPLICATION', 'application.log')),
      audit: path.join(dir, optionalEnv('LOG_FILE_AUDIT', 'audit.log')),
      error: path.join(dir, optionalEnv('LOG_FILE_ERROR', 'error.log')),
    },
  };
}

// Resolved once at module load and shared across the logging framework.
export const loggingConfig: LoggingConfig = loadLoggingConfig();
