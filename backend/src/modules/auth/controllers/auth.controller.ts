/**
 * auth.controller.ts — HTTP layer for the auth module.
 */
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { sendSuccess } from '../../../shared/utils/respond';
import { getAuthContext } from '../../../shared/middlewares/authenticate';
import { HTTP_STATUS } from '../../../shared/constants/HTTP_STATUS';
import { authService } from '../services/auth.service';
import type { RequestContext } from '../types/auth.types';
import * as validators from '../validators/auth.validators';

function requestContext(req: Request): RequestContext {
  return { userAgent: req.headers['user-agent'], ipAddress: req.ip };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = validators.validateRegister(req.body);
  sendSuccess(res, await authService.register(input, requestContext(req)), HTTP_STATUS.CREATED);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = validators.validateLogin(req.body);
  sendSuccess(res, await authService.login(input, requestContext(req)));
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = validators.validateRefresh(req.body);
  sendSuccess(res, await authService.refresh(refreshToken, requestContext(req)));
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await authService.logout(auth.sessionId, auth.username);
  sendSuccess(res, { loggedOut: true });
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await authService.logoutAll(auth.userId, auth.username);
  sendSuccess(res, { loggedOut: true, scope: 'all-sessions' });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = validators.validateForgotPassword(req.body);
  const result = await authService.forgotPassword(email);
  // Always 200 with a generic acknowledgement (no account enumeration).
  sendSuccess(res, {
    message: 'If an account exists for that email, a reset link has been issued.',
    ...result,
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = validators.validateResetPassword(req.body);
  await authService.resetPassword(token, newPassword);
  sendSuccess(res, { reset: true });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const { currentPassword, newPassword } = validators.validateChangePassword(req.body);
  await authService.changePassword(auth.userId, currentPassword, newPassword);
  sendSuccess(res, { changed: true });
});
