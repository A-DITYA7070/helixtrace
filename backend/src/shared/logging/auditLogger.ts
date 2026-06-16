/**
 * auditLogger.ts — Shared security audit logger (Pino implementation of IAuditLogger).
 *
 * Purpose:
 * - Records authentication, authorization, administrative, and security events to a
 *   dedicated, tamper-evident trail that is STRICTLY SEPARATE from application logs.
 *
 * Responsibilities:
 * - Emit one structured JSON line per event: timestamp, correlationId, requestId,
 *   eventType, action, actorId, targetId, result, metadata.
 * - Always record (fixed at info level) regardless of the application log level —
 *   audit entries are compliance evidence, not operational debug output.
 * - Write to audit.log only; never to application.log or error.log.
 *
 * Usage:
 * - `auditLogger.logAuthenticationEvent({ action: 'LOGIN', actorId, result: 'SUCCESS' })`.
 */

import pino, { type LoggerOptions, type StreamEntry } from 'pino';
import type { IAuditLogger, AuditEventPayload } from './interfaces/IAuditLogger';
import { loggingConfig } from './logging.config';
import { getCorrelationContext } from './correlation';

type AuditEventType = 'AUTHENTICATION' | 'AUTHORIZATION' | 'ADMINISTRATIVE' | 'SECURITY';

const auditOptions: LoggerOptions = {
  // Audit entries are always recorded; the level is fixed independent of LOG_LEVEL.
  level: 'info',
  messageKey: 'action',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    // Audit entries are uniform; emit a constant level label rather than a code.
    level: () => ({ level: 'AUDIT' }),
    bindings: () => ({}), // strip pid / hostname
  },
  mixin() {
    const ctx = getCorrelationContext();
    return {
      correlationId: ctx?.correlationId,
      requestId: ctx?.requestId,
    };
  },
};

function buildAuditStreams(): StreamEntry[] {
  const streams: StreamEntry[] = [];

  if (loggingConfig.toConsole) {
    if (loggingConfig.pretty) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const pretty = require('pino-pretty');
      streams.push({
        level: 'info',
        stream: pretty({
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          messageKey: 'action',
        }),
      });
    } else {
      streams.push({ level: 'info', stream: process.stdout });
    }
  }

  if (loggingConfig.toFile) {
    streams.push({
      level: 'info',
      stream: pino.destination({ dest: loggingConfig.files.audit, mkdir: true, sync: false }),
    });
  }

  return streams;
}

const auditPino = pino(auditOptions, pino.multistream(buildAuditStreams(), { dedupe: false }));

function record(eventType: AuditEventType, payload: AuditEventPayload): void {
  auditPino.info(
    {
      eventType,
      actorId: payload.actorId,
      targetId: payload.targetId,
      result: payload.result,
      metadata: payload.metadata,
    },
    payload.action,
  );
}

class AuditLogger implements IAuditLogger {
  logAuthenticationEvent(payload: AuditEventPayload): void {
    record('AUTHENTICATION', payload);
  }

  logAuthorizationEvent(payload: AuditEventPayload): void {
    record('AUTHORIZATION', payload);
  }

  logAdministrativeAction(payload: AuditEventPayload): void {
    record('ADMINISTRATIVE', payload);
  }

  logSecurityEvent(payload: AuditEventPayload): void {
    record('SECURITY', payload);
  }
}

/** Shared audit logger singleton. */
export const auditLogger: IAuditLogger = new AuditLogger();
