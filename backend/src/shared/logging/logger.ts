/**
 * logger.ts — Shared application logger (Pino implementation of ILogger).
 *
 * Purpose:
 * - The single application-wide logger. Never use console.log() in app code.
 *
 * Responsibilities:
 * - Emit structured JSON: timestamp, level, correlationId, requestId, module,
 *   event, message, metadata.
 * - Fan out to configurable sinks: pretty console (dev), application.log, and a
 *   dedicated error.log that captures error-level lines only.
 * - Inject correlationId / requestId from the request context on every line.
 * - Redact known-sensitive fields so secrets and PII never reach a log sink.
 *
 * Usage:
 * - `import { createLogger } from '.../logging/logger'`
 * - `const log = createLogger('auth'); log.info('msg', { event, metadata });`
 */

import pino, { type LoggerOptions, type StreamEntry } from 'pino';
import type { ILogger, LogFields } from './interfaces/ILogger';
import { loggingConfig } from './logging.config';
import { getCorrelationContext } from './correlation';

/**
 * Field paths redacted from every line. Defends against accidental secret/PII
 * leakage even when a caller passes an unsanitised object as metadata.
 */
const REDACT_PATHS = [
  'password',
  '*.password',
  'metadata.password',
  'token',
  '*.token',
  'metadata.token',
  'accessToken',
  'refreshToken',
  'authorization',
  '*.authorization',
  'secret',
  '*.secret',
  'apiKey',
  '*.apiKey',
  'sessionId',
  '*.sessionId',
  'cookie',
  '*.cookie',
  'set-cookie',
];

const baseOptions: LoggerOptions = {
  level: loggingConfig.level,
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    // Emit the level as an uppercase label (INFO) rather than a numeric code.
    level: (label) => ({ level: label.toUpperCase() }),
    // Strip pid / hostname so the line matches the documented structured schema.
    bindings: () => ({}),
  },
  // Pull correlation identifiers from the active request context on every line.
  mixin() {
    const ctx = getCorrelationContext();
    return {
      correlationId: ctx?.correlationId,
      requestId: ctx?.requestId,
    };
  },
  redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
};

function buildStreams(): StreamEntry[] {
  const streams: StreamEntry[] = [];

  if (loggingConfig.toConsole) {
    if (loggingConfig.pretty) {
      // pino-pretty is a dev-only dependency; required lazily so production never
      // needs it installed.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const pretty = require('pino-pretty');
      streams.push({
        level: loggingConfig.level,
        stream: pretty({
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          messageKey: 'message',
        }),
      });
    } else {
      streams.push({ level: loggingConfig.level, stream: process.stdout });
    }
  }

  if (loggingConfig.toFile) {
    // application.log — everything at the configured level and above.
    streams.push({
      level: loggingConfig.level,
      stream: pino.destination({ dest: loggingConfig.files.application, mkdir: true, sync: false }),
    });
    // error.log — error-level lines only, for fast triage.
    streams.push({
      level: 'error',
      stream: pino.destination({ dest: loggingConfig.files.error, mkdir: true, sync: false }),
    });
  }

  return streams;
}

const root = pino(baseOptions, pino.multistream(buildStreams(), { dedupe: false }));

/** Wraps a Pino instance behind the implementation-agnostic ILogger contract. */
function wrap(instance: pino.Logger): ILogger {
  const emit =
    (level: 'trace' | 'debug' | 'info' | 'warn' | 'error') =>
    (message: string, fields?: LogFields): void => {
      instance[level](fields ?? {}, message);
    };

  return {
    trace: emit('trace'),
    debug: emit('debug'),
    info: emit('info'),
    warn: emit('warn'),
    error: emit('error'),
    child: (bindings: Record<string, unknown>): ILogger => wrap(instance.child(bindings)),
  };
}

/** Create a module-scoped logger; the module name is bound to every line. */
export function createLogger(module: string): ILogger {
  return wrap(root.child({ module }));
}

/** Default application logger. Prefer a module-scoped logger via createLogger(). */
export const logger: ILogger = createLogger('application');
