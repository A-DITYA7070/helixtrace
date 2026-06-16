/**
 * auth.service.ts — Authentication, session, and credential lifecycle.
 *
 * Implements: register, login (with account lockout), logout / logout-all,
 * refresh-token rotation, forgot/reset password (revokes all sessions), and
 * change password. All security-relevant events are written to the audit log.
 *
 * Authorization is embedded into the access token: at session-issue time the
 * user's roles and feature keys are resolved and signed into the JWT.
 */
import type { User } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import { userDao } from '../../user/dao/user.dao';
import { userService, toPublicUser } from '../../user/services/user.service';
import { roleService } from '../../role/services/role.service';
import { sessionDao } from '../dao/session.dao';
import { passwordResetTokenDao } from '../dao/passwordResetToken.dao';
import { tokenService } from './token.service';
import type { IAuthService } from '../interfaces/IAuthService';
import type {
  AuthResult,
  RefreshResult,
  LoginInput,
  RegisterInput,
  RequestContext,
  ResolvedAuthorization,
} from '../types/auth.types';
import type { PublicUser } from '../../user/types/user.types';
import { authConfig } from '../../../config/auth.config';
import { hashPassword, verifyPassword } from '../../../shared/libraries/password';
import { generateOpaqueToken, sha256Hex } from '../../../shared/libraries/cryptoTokens';
import { SYSTEM_ROLES } from '../../../shared/constants/FEATURES';
import { AuthenticationError } from '../../../shared/errors/AuthenticationError';
import { ValidationError } from '../../../shared/errors/ValidationError';
import { auditLogger } from '../../../shared/logging/auditLogger';

class AuthService implements IAuthService {
  // ── Authorization resolution ─────────────────────────────────────
  private async resolveAuthorization(userId: string): Promise<ResolvedAuthorization> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId, role: { deletedAt: null } },
      include: { role: { include: { roleFeatures: { include: { feature: true } } } } },
    });

    const roles = userRoles.map((ur) => ur.role.name);
    const features = new Set<string>();
    for (const ur of userRoles) {
      for (const rf of ur.role.roleFeatures) {
        if (!rf.feature.deletedAt) features.add(rf.feature.key);
      }
    }
    return { roles, features: [...features] };
  }

  // ── Session issuance ─────────────────────────────────────────────
  private async issueSession(user: PublicUser, ctx: RequestContext): Promise<AuthResult> {
    const { roles, features } = await this.resolveAuthorization(user.id);

    const refresh = tokenService.createRefreshToken();
    const refreshExpiresAt = new Date(Date.now() + authConfig.refresh.ttlSeconds * 1000);

    const session = await sessionDao.create({
      userId: user.id,
      refreshTokenHash: refresh.hash,
      refreshExpiresAt,
      userAgent: ctx.userAgent ?? null,
      ipAddress: ctx.ipAddress ?? null,
    });

    const access = tokenService.buildAccessToken({
      sub: user.id,
      sid: session.id,
      username: user.username,
      organizationId: user.organizationId,
      roles,
      features,
    });

    return {
      user,
      sessionId: session.id,
      tokens: {
        tokenType: 'Bearer',
        accessToken: access.token,
        accessTokenExpiresIn: access.expiresInSeconds,
        refreshToken: refresh.token,
      },
    };
  }

  // ── Register ─────────────────────────────────────────────────────
  async register(input: RegisterInput, ctx: RequestContext): Promise<AuthResult> {
    const user = await userService.createUser(
      {
        username: input.username,
        email: input.email,
        password: input.password,
        firstName: input.firstName ?? null,
        lastName: input.lastName ?? null,
      },
      'self-registration',
    );

    // Assign the default USER role so the account has baseline permissions.
    const defaultRole = await prisma.role.findFirst({
      where: { organizationId: user.organizationId, name: SYSTEM_ROLES.USER, deletedAt: null },
    });
    if (defaultRole) {
      await roleService.assignRoleToUser(user.id, defaultRole.id, 'system');
    }

    auditLogger.logAuthenticationEvent({
      action: 'REGISTER',
      actorId: user.id,
      result: 'SUCCESS',
      metadata: { username: user.username },
    });

    return this.issueSession(user, ctx);
  }

  // ── Login ────────────────────────────────────────────────────────
  async login(input: LoginInput, ctx: RequestContext): Promise<AuthResult> {
    const user = await userDao.findByUsernameOrEmail(input.identifier);
    if (!user) {
      auditLogger.logAuthenticationEvent({
        action: 'LOGIN',
        result: 'FAILURE',
        metadata: { identifier: input.identifier, reason: 'user_not_found' },
      });
      throw new AuthenticationError('Login failed: user not found');
    }

    this.assertLoginable(user);

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      await this.registerFailedLogin(user);
      auditLogger.logAuthenticationEvent({
        action: 'LOGIN',
        actorId: user.id,
        result: 'FAILURE',
        metadata: { reason: 'bad_password' },
      });
      throw new AuthenticationError('Login failed: bad password');
    }

    await userDao.resetFailedAttempts(user.id);
    await userDao.updateLastLogin(user.id);

    auditLogger.logAuthenticationEvent({
      action: 'LOGIN',
      actorId: user.id,
      result: 'SUCCESS',
      metadata: { username: user.username },
    });

    return this.issueSession(toPublicUser(user), ctx);
  }

  /** Throws if the account is disabled or currently locked. Auto-unlocks expired locks. */
  private assertLoginable(user: User): void {
    if (user.status === 'disabled') {
      throw new AuthenticationError('Account disabled', {
        userMessage: 'Your account is disabled. Contact an administrator.',
      });
    }
    if (user.status === 'locked') {
      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        throw new AuthenticationError('Account locked', {
          userMessage: 'Account temporarily locked due to failed login attempts. Try again later.',
        });
      }
      // Lock window elapsed — caller proceeds to verify; resetFailedAttempts on success clears it.
    }
  }

  private async registerFailedLogin(user: User): Promise<void> {
    const attempts = await userDao.incrementFailedAttempts(user.id);
    if (attempts >= authConfig.lockout.maxFailedAttempts) {
      await userDao.lockUntil(user.id, new Date(Date.now() + authConfig.lockout.lockoutDurationMs));
      auditLogger.logSecurityEvent({
        action: 'ACCOUNT_LOCKED',
        actorId: user.id,
        result: 'SUCCESS',
        metadata: { attempts },
      });
    }
  }

  // ── Logout ───────────────────────────────────────────────────────
  async logout(sessionId: string, actor: string): Promise<void> {
    await sessionDao.revoke(sessionId);
    auditLogger.logAuthenticationEvent({
      action: 'LOGOUT',
      actorId: actor,
      result: 'SUCCESS',
      metadata: { sessionId },
    });
  }

  async logoutAll(userId: string, actor: string): Promise<void> {
    await sessionDao.revokeAllForUser(userId);
    auditLogger.logAuthenticationEvent({
      action: 'LOGOUT_ALL',
      actorId: actor,
      result: 'SUCCESS',
      metadata: { userId },
    });
  }

  // ── Refresh (rotation) ───────────────────────────────────────────
  async refresh(refreshToken: string, ctx: RequestContext): Promise<RefreshResult> {
    const hash = tokenService.hashRefreshToken(refreshToken);
    const session = await sessionDao.findByRefreshHash(hash);

    if (!session || session.revokedAt || session.refreshExpiresAt.getTime() <= Date.now()) {
      throw new AuthenticationError('Invalid or expired refresh token', {
        userMessage: 'Your session has expired. Please log in again.',
      });
    }

    const user = await userDao.findById(session.userId);
    if (!user || user.status !== 'active') {
      throw new AuthenticationError('Account is not active', {
        userMessage: 'Your session has expired. Please log in again.',
      });
    }

    // Rotate the refresh token in place (old token no longer matches → reuse denied).
    const newRefreshTokenPlain = generateOpaqueToken(48);
    const newRefreshHash = sha256Hex(newRefreshTokenPlain);
    const newExpiry = new Date(Date.now() + authConfig.refresh.ttlSeconds * 1000);
    await sessionDao.rotate(session.id, newRefreshHash, newExpiry);

    const { roles, features } = await this.resolveAuthorization(user.id);
    const access = tokenService.buildAccessToken({
      sub: user.id,
      sid: session.id,
      username: user.username,
      organizationId: user.organizationId,
      roles,
      features,
    });

    auditLogger.logAuthenticationEvent({
      action: 'TOKEN_REFRESH',
      actorId: user.id,
      result: 'SUCCESS',
      metadata: { sessionId: session.id, userAgent: ctx.userAgent },
    });

    return {
      sessionId: session.id,
      tokens: {
        tokenType: 'Bearer',
        accessToken: access.token,
        accessTokenExpiresIn: access.expiresInSeconds,
        refreshToken: newRefreshTokenPlain,
      },
    };
  }

  // ── Forgot / Reset password ──────────────────────────────────────
  async forgotPassword(email: string): Promise<{ resetToken?: string }> {
    const user = await userDao.findByEmail(email);
    // Do not reveal whether the account exists.
    if (!user) return {};

    const token = generateOpaqueToken(32);
    const tokenHash = sha256Hex(token);
    const expiresAt = new Date(Date.now() + authConfig.passwordReset.ttlSeconds * 1000);
    await passwordResetTokenDao.deleteUnusedForUser(user.id);
    await passwordResetTokenDao.create({ userId: user.id, tokenHash, expiresAt });

    auditLogger.logAuthenticationEvent({
      action: 'PASSWORD_RESET_REQUESTED',
      actorId: user.id,
      result: 'SUCCESS',
    });

    // No email transport yet — surface the token only outside production for testing.
    const isProd = (process.env.NODE_ENV ?? 'development') === 'production';
    return isProd ? {} : { resetToken: token };
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const record = await passwordResetTokenDao.findByHash(sha256Hex(token));
    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      throw new ValidationError('Invalid or expired password reset token', {
        userMessage: 'This password reset link is invalid or has expired.',
      });
    }

    const passwordHash = await hashPassword(newPassword);
    await userDao.updatePassword(record.userId, passwordHash, 'password-reset');
    await passwordResetTokenDao.markUsed(record.id);
    await passwordResetTokenDao.deleteUnusedForUser(record.userId);
    await sessionDao.revokeAllForUser(record.userId); // revoke all sessions on reset

    auditLogger.logAuthenticationEvent({
      action: 'PASSWORD_RESET',
      actorId: record.userId,
      result: 'SUCCESS',
    });
  }

  // ── Change password ──────────────────────────────────────────────
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await userDao.findById(userId);
    if (!user) {
      throw new AuthenticationError('User not found', { userMessage: 'Authentication required.' });
    }

    const valid = await verifyPassword(user.passwordHash, currentPassword);
    if (!valid) {
      auditLogger.logAuthenticationEvent({
        action: 'PASSWORD_CHANGE',
        actorId: userId,
        result: 'FAILURE',
        metadata: { reason: 'bad_current_password' },
      });
      throw new AuthenticationError('Current password is incorrect', {
        userMessage: 'Your current password is incorrect.',
      });
    }

    const passwordHash = await hashPassword(newPassword);
    await userDao.updatePassword(userId, passwordHash, userId);
    await sessionDao.revokeAllForUser(userId); // revoke existing sessions on change

    auditLogger.logAuthenticationEvent({
      action: 'PASSWORD_CHANGE',
      actorId: userId,
      result: 'SUCCESS',
    });
  }
}

export const authService: IAuthService = new AuthService();
