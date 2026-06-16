/**
 * Express type augmentation — adds the authenticated principal to Request.
 */
import type { AuthContext } from './AuthContext';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by the authentication middleware; undefined on unauthenticated routes. */
      auth?: AuthContext;
    }
  }
}

export {};
