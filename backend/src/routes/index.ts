/**
 * routes/index.ts — Root API router, mounted at /api/v1.
 */
import { Router } from 'express';
import { healthRouter } from './health.routes';
import { authRouter } from '../modules/auth/routes/auth.routes';
import { userRouter } from '../modules/user/routes/user.routes';
import { roleRouter } from '../modules/role/routes/role.routes';
import { permissionRouter } from '../modules/permission/routes/permission.routes';

export const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/roles', roleRouter);
router.use('/permissions', permissionRouter);
