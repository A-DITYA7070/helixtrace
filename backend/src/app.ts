/**
 * app.ts — Express application factory.
 *
 * Wires the middleware pipeline in order: security headers → CORS → body parsing
 * → request logging (correlation context) → API docs → routes → 404 → Sentry
 * capture → global error handler. The error handler is always registered last.
 */
import express, { type Application, type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';

import { requestLogger } from './shared/logging/requestLogger';
import { errorHandler } from './shared/errors/errorHandler';
import { NotFoundError } from './shared/errors/NotFoundError';
import { HTTP_STATUS } from './shared/constants/HTTP_STATUS';
import { captureException } from './config/sentry';
import { router } from './routes';

export function createApp(): Application {
  const app = express();

  app.disable('x-powered-by');

  // Security + CORS + body parsing.
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Establishes correlation context and logs request start/completion.
  app.use(requestLogger());

  // API documentation — served everywhere except the test environment.
  // Loaded from the generated spec (npm run swagger:gen → swagger-output.json).
  if (process.env.NODE_ENV !== 'test') {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const swaggerUi = require('swagger-ui-express');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const swaggerDocument = require('../swagger-output.json');
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
    app.get('/docs.json', (_req: Request, res: Response) => {
      res.json(swaggerDocument);
    });
  }

  // Service metadata at the root.
  app.get('/', (_req: Request, res: Response) => {
    res.status(HTTP_STATUS.OK).json({
      success: true,
      statusCode: HTTP_STATUS.OK,
      data: { name: 'helixtrace-backend', version: '0.1.0', docs: '/docs' },
    });
  });

  // Versioned API surface.
  app.use('/api/v1', router);

  // Unmatched routes → typed NotFoundError, handled centrally.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
  });

  // Forward errors to Sentry (no-op when disabled), then handle centrally.
  app.use((err: unknown, _req: Request, _res: Response, next: NextFunction) => {
    captureException(err);
    next(err);
  });
  app.use(errorHandler());

  return app;
}
