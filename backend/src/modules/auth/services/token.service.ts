/**
 * token.service.ts — Token minting for the auth module.
 *
 * Access tokens are signed JWTs (carry roles + features). Refresh tokens are
 * opaque high-entropy strings; only their SHA-256 hash is ever stored.
 */
import { signAccessToken, type AccessTokenClaims } from '../../../shared/libraries/jwt';
import { generateOpaqueToken, sha256Hex } from '../../../shared/libraries/cryptoTokens';

export const tokenService = {
  /** Mint a signed access token. */
  buildAccessToken(claims: AccessTokenClaims): { token: string; expiresInSeconds: number } {
    return signAccessToken(claims);
  },

  /** Create an opaque refresh token and its storage hash. */
  createRefreshToken(): { token: string; hash: string } {
    const token = generateOpaqueToken(48);
    return { token, hash: sha256Hex(token) };
  },

  /** Hash a presented refresh token for lookup. */
  hashRefreshToken(token: string): string {
    return sha256Hex(token);
  },
};
