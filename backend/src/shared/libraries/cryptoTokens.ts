/**
 * cryptoTokens.ts — Opaque token generation + hashing.
 *
 * Used for refresh tokens and password-reset tokens. The plaintext token is
 * returned to the client exactly once; only its SHA-256 hash is ever persisted.
 */
import { randomBytes, createHash } from 'node:crypto';

/** Generate a high-entropy, URL-safe opaque token (default 32 bytes → 256 bits). */
export function generateOpaqueToken(byteLength = 32): string {
  return randomBytes(byteLength).toString('base64url');
}

/** SHA-256 hex digest — stable, suitable for indexed equality lookups. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
