/**
 * user.routes.ts — Mounted at /api/v1/users.
 *
 * Profile routes require only authentication; administrative routes additionally
 * require the relevant USER_* feature. /me is declared before /:id so it is not
 * captured as an id.
 */
import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate';
import { requireFeature } from '../../../shared/middlewares/authorize';
import { FEATURES } from '../../../shared/constants/FEATURES';
import * as controller from '../controllers/user.controller';

export const userRouter = Router();

// Self-service profile + metadata (any authenticated user).
userRouter.get('/me', authenticate, controller.getMyProfile);
userRouter.patch('/me', authenticate, controller.updateMyProfile);
userRouter.get('/me/metadata', authenticate, controller.getMyMetadata);
userRouter.patch('/me/metadata', authenticate, controller.updateMyMetadata);

// Administrative user management (feature-gated).
userRouter.post('/', authenticate, requireFeature(FEATURES.USER_CREATE), controller.createUser);
userRouter.get('/', authenticate, requireFeature(FEATURES.USER_VIEW), controller.listUsers);
userRouter.get('/:id', authenticate, requireFeature(FEATURES.USER_VIEW), controller.getUser);
userRouter.patch('/:id', authenticate, requireFeature(FEATURES.USER_UPDATE), controller.updateUser);
userRouter.post('/:id/disable', authenticate, requireFeature(FEATURES.USER_DISABLE), controller.disableUser);
userRouter.post('/:id/enable', authenticate, requireFeature(FEATURES.USER_DISABLE), controller.enableUser);
