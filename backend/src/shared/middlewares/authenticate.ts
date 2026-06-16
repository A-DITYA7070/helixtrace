/**
 * authenticate.ts — RequireAuthentication middleware.
 *
 * Validates the Bearer access token (signature + expiry), then confirms the
 * session is still live and the user is active — this is what makes logout and
 * password-reset revocation effective despite stateless tokens. On success the
 * resolved principal is attached as req.auth.
 */
import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../libraries/jwt';
import { prisma } from '../../database/prismaClient';
import { AuthenticationError } from '../errors/AuthenticationError';
import type { AuthContext } from '../types/AuthContext';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing or malformed Authorization header', {
        userMessage: 'Authentication required.',
      });
    }

    const token = header.slice('Bearer '.length).trim();

    let claims;
    try {
      claims = verifyAccessToken(token);
    } catch (err) {
      throw new AuthenticationError('Invalid or expired access token', {
        cause: err,
        userMessage: 'Authentication required.',
      });
    }

    // Session-revocation + account-status gate (one indexed PK read).
    const session = await prisma.session.findUnique({
      where: { id: claims.sid },
      select: {
        revokedAt: true,
        user: { select: { status: true, deletedAt: true } },
      },
    });

    if (!session || session.revokedAt || session.user.deletedAt || session.user.status !== 'active') {
      throw new AuthenticationError('Session is no longer valid', {
        userMessage: 'Authentication required.',
      });
    }

    const auth: AuthContext = {
      userId: claims.sub,
      username: claims.username,
      organizationId: claims.organizationId,
      roles: claims.roles,
      features: claims.features,
      sessionId: claims.sid,
      jti: claims.jti,
    };
    req.auth = auth;
    next();
  } catch (err) {
    next(err);
  }
}

/** Alias matching the spec's RequireAuthentication() naming. */
export const requireAuthentication = authenticate;

/** Return the authenticated principal or throw — use inside protected handlers. */
export function getAuthContext(req: Request): AuthContext {
  if (!req.auth) {
    throw new AuthenticationError('Authentication required', { userMessage: 'Authentication required.' });
  }
  return req.auth;
}
