/**
 * health.routes.ts — Liveness and database-connectivity probe.
 *
 * GET /api/v1/health → 200 when the process is up and the database answers a
 * trivial query; delegates to the global error handler (→ 500) otherwise.
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { prisma } from '../database/prismaClient';
import { HTTP_STATUS } from '../shared/constants/HTTP_STATUS';
import type { ApiResponse } from '../shared/types/ApiResponse';

export const healthRouter = Router();

healthRouter.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const body: ApiResponse<{ status: string; database: string; uptimeSeconds: number }> = {
      success: true,
      statusCode: HTTP_STATUS.OK,
      data: {
        status: 'healthy',
        database: 'up',
        uptimeSeconds: Math.round(process.uptime() * 100) / 100,
      },
    };
    res.status(HTTP_STATUS.OK).json(body);
  } catch (err) {
    next(err);
  }
});
