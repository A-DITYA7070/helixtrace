/**
 * auth.routes.ts — Mounted at /api/v1/auth.
 *
 * Login / refresh / forgot-password are public but rate-limited. Logout and
 * change-password require a valid access token.
 */
import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate';
import { loginRateLimiter } from '../../../shared/middlewares/rateLimit';
import * as controller from '../controllers/auth.controller';

export const authRouter = Router();

// Public (rate-limited where credentials are involved).
authRouter.post('/register', controller.register);
authRouter.post('/login', loginRateLimiter, controller.login);
authRouter.post('/refresh', controller.refresh);
authRouter.post('/forgot-password', loginRateLimiter, controller.forgotPassword);
authRouter.post('/reset-password', loginRateLimiter, controller.resetPassword);

// Authenticated.
authRouter.post('/logout', authenticate, controller.logout);
authRouter.post('/logout-all', authenticate, controller.logoutAll);
authRouter.post('/change-password', authenticate, controller.changePassword);
