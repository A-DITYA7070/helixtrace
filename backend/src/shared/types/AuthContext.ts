/**
 * AuthContext — The authenticated principal attached to a request.
 *
 * Populated by the authentication middleware from a verified access token and a
 * live session check. Authorization middleware reads `roles` / `features` from here.
 */
export interface AuthContext {
  userId: string;
  username: string;
  organizationId: string;
  roles: string[];
  features: string[];
  sessionId: string;
  jti: string;
}
