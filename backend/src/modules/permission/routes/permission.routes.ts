/**
 * permission.routes.ts — Mounted at /api/v1/permissions. Authentication + the
 * relevant FEATURE_* permission required on every route.
 */
import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate';
import { requireFeature } from '../../../shared/middlewares/authorize';
import { FEATURES } from '../../../shared/constants/FEATURES';
import * as controller from '../controllers/permission.controller';

export const permissionRouter = Router();

// Role ↔ feature assignment (permission management).
permissionRouter.get('/roles/:roleId/features', authenticate, requireFeature(FEATURES.FEATURE_VIEW), controller.getRoleFeatures);
permissionRouter.post('/roles/:roleId/features/:featureId', authenticate, requireFeature(FEATURES.FEATURE_ASSIGN), controller.assignFeatureToRole);
permissionRouter.delete('/roles/:roleId/features/:featureId', authenticate, requireFeature(FEATURES.FEATURE_ASSIGN), controller.removeFeatureFromRole);

// Feature CRUD.
permissionRouter.post('/features', authenticate, requireFeature(FEATURES.FEATURE_CREATE), controller.createFeature);
permissionRouter.get('/features', authenticate, requireFeature(FEATURES.FEATURE_VIEW), controller.listFeatures);
permissionRouter.get('/features/:id', authenticate, requireFeature(FEATURES.FEATURE_VIEW), controller.getFeature);
permissionRouter.patch('/features/:id', authenticate, requireFeature(FEATURES.FEATURE_UPDATE), controller.updateFeature);
permissionRouter.delete('/features/:id', authenticate, requireFeature(FEATURES.FEATURE_DELETE), controller.deleteFeature);
