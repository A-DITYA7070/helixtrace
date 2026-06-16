/**
 * correlation.ts — Request / correlation identifier propagation.
 *
 * Purpose:
 * - Carry a correlationId (spans the whole logical operation, may cross services)
 *   and a requestId (unique per HTTP request) through every application layer
 *   without threading them manually through function signatures.
 *
 * Responsibilities:
 * - Generate identifiers, and bind them to an AsyncLocalStorage context that the
 *   logger and audit logger read automatically.
 * - Enable request, error, and audit tracing from a single source of truth.
 *
 * Usage:
 * - The request logger calls `runWithCorrelation({ correlationId, requestId }, next)`
 *   at the edge; everything downstream resolves them via `getCorrelationId()` etc.
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

export interface CorrelationContext {
  /** Spans the whole logical operation; propagated across service boundaries. */
  correlationId: string;
  /** Unique to a single inbound HTTP request. */
  requestId: string;
}

const storage = new AsyncLocalStorage<CorrelationContext>();

/** Generate a new correlation identifier (UUID v4). */
export function generateCorrelationId(): string {
  return randomUUID();
}

/** Generate a new request identifier (UUID v4). */
export function generateRequestId(): string {
  return randomUUID();
}

/**
 * Run `fn` (and all async work it spawns) with the given correlation context
 * bound. The context is automatically available to loggers within this scope.
 */
export function runWithCorrelation<T>(context: CorrelationContext, fn: () => T): T {
  return storage.run(context, fn);
}

/** Returns the active correlation context, or undefined when outside a request scope. */
export function getCorrelationContext(): CorrelationContext | undefined {
  return storage.getStore();
}

export function getCorrelationId(): string | undefined {
  return storage.getStore()?.correlationId;
}

export function getRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}
