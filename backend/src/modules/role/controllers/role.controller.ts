/**
 * role.controller.ts — HTTP layer for the role module.
 */
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { sendSuccess } from '../../../shared/utils/respond';
import { getAuthContext } from '../../../shared/middlewares/authenticate';
import { HTTP_STATUS } from '../../../shared/constants/HTTP_STATUS';
import { parsePagination } from '../../../shared/validators/validate';
import { roleService } from '../services/role.service';
import * as validators from '../validators/role.validators';

export const createRole = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateCreateRole(req.body);
  sendSuccess(res, await roleService.createRole(input, auth.organizationId, auth.username), HTTP_STATUS.CREATED);
});

export const listRoles = asyncHandler(async (req: Request, res: Response) => {
  const { limit, offset } = parsePagination(req.query as Record<string, unknown>);
  sendSuccess(res, await roleService.listRoles({ limit, offset }));
});

export const getRole = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await roleService.getRole(req.params.id));
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateUpdateRole(req.body);
  sendSuccess(res, await roleService.updateRole(req.params.id, input, auth.username));
});

export const deleteRole = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await roleService.deleteRole(req.params.id, auth.username);
  sendSuccess(res, { deleted: true, id: req.params.id });
});

export const assignRoleToUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await roleService.assignRoleToUser(req.params.userId, req.params.roleId, auth.username);
  sendSuccess(res, { assigned: true, userId: req.params.userId, roleId: req.params.roleId });
});

export const removeRoleFromUser = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await roleService.removeRoleFromUser(req.params.userId, req.params.roleId, auth.username);
  sendSuccess(res, { removed: true, userId: req.params.userId, roleId: req.params.roleId });
});

export const getUserRoles = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await roleService.getUserRoles(req.params.userId));
});
