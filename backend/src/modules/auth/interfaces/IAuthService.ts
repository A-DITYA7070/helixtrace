/**
 * IAuthService — Business contract for authentication and session lifecycle.
 */
import type {
  AuthResult,
  RefreshResult,
  LoginInput,
  RegisterInput,
  RequestContext,
} from '../types/auth.types';

export interface IAuthService {
  register(input: RegisterInput, ctx: RequestContext): Promise<AuthResult>;
  login(input: LoginInput, ctx: RequestContext): Promise<AuthResult>;
  logout(sessionId: string, actor: string): Promise<void>;
  logoutAll(userId: string, actor: string): Promise<void>;
  refresh(refreshToken: string, ctx: RequestContext): Promise<RefreshResult>;
  /** Always resolves; returns a token only in non-production (no email transport yet). */
  forgotPassword(email: string): Promise<{ resetToken?: string }>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;
}
