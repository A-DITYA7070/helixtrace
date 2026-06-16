/**
 * permission.controller.ts — HTTP layer for the permission module.
 */
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { sendSuccess } from '../../../shared/utils/respond';
import { getAuthContext } from '../../../shared/middlewares/authenticate';
import { HTTP_STATUS } from '../../../shared/constants/HTTP_STATUS';
import { parsePagination } from '../../../shared/validators/validate';
import { featureService } from '../services/feature.service';
import * as validators from '../validators/feature.validators';

export const createFeature = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateCreateFeature(req.body);
  sendSuccess(res, await featureService.createFeature(input, auth.username), HTTP_STATUS.CREATED);
});

export const listFeatures = asyncHandler(async (req: Request, res: Response) => {
  const { limit, offset } = parsePagination(req.query as Record<string, unknown>);
  sendSuccess(res, await featureService.listFeatures({ limit, offset }));
});

export const getFeature = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await featureService.getFeature(req.params.id));
});

export const updateFeature = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  const input = validators.validateUpdateFeature(req.body);
  sendSuccess(res, await featureService.updateFeature(req.params.id, input, auth.username));
});

export const deleteFeature = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await featureService.deleteFeature(req.params.id, auth.username);
  sendSuccess(res, { deleted: true, id: req.params.id });
});

export const assignFeatureToRole = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await featureService.assignFeatureToRole(req.params.roleId, req.params.featureId, auth.username);
  sendSuccess(res, { assigned: true, roleId: req.params.roleId, featureId: req.params.featureId });
});

export const removeFeatureFromRole = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuthContext(req);
  await featureService.removeFeatureFromRole(req.params.roleId, req.params.featureId, auth.username);
  sendSuccess(res, { removed: true, roleId: req.params.roleId, featureId: req.params.featureId });
});

export const getRoleFeatures = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, await featureService.getRoleFeatures(req.params.roleId));
});
