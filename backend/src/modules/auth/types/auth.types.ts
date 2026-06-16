/**
 * auth.types.ts — Authentication module data contracts.
 */
import type { PublicUser } from '../../user/types/user.types';

export interface TokenPair {
  tokenType: 'Bearer';
  accessToken: string;
  /** Access-token lifetime in seconds. */
  accessTokenExpiresIn: number;
  refreshToken: string;
}

export interface AuthResult {
  user: PublicUser;
  tokens: TokenPair;
  sessionId: string;
}

export interface RefreshResult {
  tokens: TokenPair;
  sessionId: string;
}

export interface LoginInput {
  /** Username or email. */
  identifier: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  firstName?: string | null;
  lastName?: string | null;
}

/** Request metadata captured on the session for audit/forensics. */
export interface RequestContext {
  userAgent?: string;
  ipAddress?: string;
}

/** Resolved authorization for a user — embedded into the access token. */
export interface ResolvedAuthorization {
  roles: string[];
  features: string[];
}
