/**
 * jwt.ts — Access-token signing and verification.
 *
 * Generic JWT infrastructure shared by the auth module (signing) and the
 * authentication middleware (verification). The token is self-describing: it
 * carries the user's roles and feature keys so authorization is stateless.
 */
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { authConfig } from '../../config/auth.config';

/** Claims embedded in every access token. */
export interface AccessTokenClaims {
  /** Subject — the user id. */
  sub: string;
  /** Session id — links the token to a revocable session row. */
  sid: string;
  username: string;
  organizationId: string;
  roles: string[];
  features: string[];
}

export interface VerifiedAccessToken extends AccessTokenClaims {
  jti: string;
  iat: number;
  exp: number;
}

export function signAccessToken(claims: AccessTokenClaims): {
  token: string;
  expiresInSeconds: number;
} {
  const expiresInSeconds = authConfig.jwt.accessTtlSeconds;
  const token = jwt.sign(claims, authConfig.jwt.secret, {
    expiresIn: expiresInSeconds,
    issuer: authConfig.jwt.issuer,
    audience: authConfig.jwt.audience,
    jwtid: randomUUID(),
  });
  return { token, expiresInSeconds };
}

/** Verify signature, expiry, issuer, and audience. Throws on any failure. */
export function verifyAccessToken(token: string): VerifiedAccessToken {
  return jwt.verify(token, authConfig.jwt.secret, {
    issuer: authConfig.jwt.issuer,
    audience: authConfig.jwt.audience,
  }) as VerifiedAccessToken;
}
