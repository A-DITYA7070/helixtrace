/**
 * user.controller.ts — HTTP layer for the user module. Thin: validate → service.
 */
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { sendSuccess } from '../../../shared/utils/respond';
import { getAuthContext } from '../../../shared/middlewares/authenticate';
import { HTTP_STATUS } from '../../../shared/constants/HTTP_STATUS';
import { parsePagination } from '../../../shared/validators/validate';
import { userService } from '../services/user.service';
import * as validators from '../validators/user.validators';

// ── Self-service profile ───────────────────────────────────────────
export const getMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  sendSuccess(res, await userService.getProfile(auth.userId));
});

export const updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateUpdateProfile(req.body);
  sendSuccess(res, await userService.updateProfile(auth.userId, input, auth.username));
});

export const getMyMetadata = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  sendSuccess(res, await userService.getMetadata(auth.userId));
});

export const updateMyMetadata = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const metadata = validators.validateMetadataBody(req.body);
  sendSuccess(res, await userService.updateMetadata(auth.userId, metadata, auth.username));
});

// ── Administrative user management ─────────────────────────────────
export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateCreateUser(req.body);
  sendSuccess(res, await userService.createUser(input, auth.username), HTTP_STATUS.CREATED);
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { limit, offset } = parsePagination(req.query as Record<string, unknown>);
  sendSuccess(res, await userService.listUsers({ limit, offset }));
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await userService.getUser(req.params.id));
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateAdminUpdateUser(req.body);
  sendSuccess(res, await userService.updateUser(req.params.id, input, auth.username));
});

export const disableUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  sendSuccess(res, await userService.disableUser(req.params.id, auth.username));
});

export const enableUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  sendSuccess(res, await userService.enableUser(req.params.id, auth.username));
});
