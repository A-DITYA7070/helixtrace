/**
 * role.routes.ts — Mounted at /api/v1/roles. All routes require authentication
 * plus the relevant ROLE_* feature.
 */
import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate';
import { requireFeature } from '../../../shared/middlewares/authorize';
import { FEATURES } from '../../../shared/constants/FEATURES';
import * as controller from '../controllers/role.controller';

export const roleRouter = Router();

// View a user's roles (specific path declared before /:id).
roleRouter.get('/users/:userId', authenticate, requireFeature(FEATURES.ROLE_VIEW), controller.getUserRoles);

// User-role assignment.
roleRouter.post('/:roleId/users/:userId', authenticate, requireFeature(FEATURES.ROLE_ASSIGN), controller.assignRoleToUser);
roleRouter.delete('/:roleId/users/:userId', authenticate, requireFeature(FEATURES.ROLE_ASSIGN), controller.removeRoleFromUser);

// Role CRUD.
roleRouter.post('/', authenticate, requireFeature(FEATURES.ROLE_CREATE), controller.createRole);
roleRouter.get('/', authenticate, requireFeature(FEATURES.ROLE_VIEW), controller.listRoles);
roleRouter.get('/:id', authenticate, requireFeature(FEATURES.ROLE_VIEW), controller.getRole);
roleRouter.patch('/:id', authenticate, requireFeature(FEATURES.ROLE_UPDATE), controller.updateRole);
roleRouter.delete('/:id', authenticate, requireFeature(FEATURES.ROLE_DELETE), controller.deleteRole);
