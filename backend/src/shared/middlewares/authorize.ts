/**
 * authorize.ts — RequireRole / RequireFeature middleware.
 *
 * Reads roles and feature keys from req.auth (populated by authenticate) and
 * enforces the authorization flow: JWT → User → Roles → Features → Allow/Deny.
 * Missing authentication → 401; insufficient permission → 403.
 */
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { AuthorizationError } from '../errors/AuthorizationError';
import { getAuthContext } from './authenticate';

/** Allow if the principal holds ANY of the listed roles. */
export function requireRole(...roles: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const auth = getAuthContext(req);
      const allowed = roles.some((role) => auth.roles.includes(role));
      if (!allowed) {
        throw new AuthorizationError(`User ${auth.userId} lacks any required role`, {
          metadata: { required: roles, held: auth.roles },
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Allow only if the principal holds ALL of the listed features. */
export function requireFeature(...features: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const auth = getAuthContext(req);
      const missing = features.filter((feature) => !auth.features.includes(feature));
      if (missing.length > 0) {
        throw new AuthorizationError(`User ${auth.userId} missing required feature(s)`, {
          metadata: { required: features, missing },
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
