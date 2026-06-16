/**
 * server.ts — HTTP server entry point.
 *
 * Loads environment first (so config modules validating env at import time see it),
 * initialises optional Sentry, starts the HTTP server, and installs graceful
 * shutdown handlers that drain connections and disconnect Prisma.
 */
import 'dotenv/config';

import type { Server } from 'node:http';
import { createApp } from './app';
import { initSentry } from './config/sentry';
import { databaseConfig } from './config/database.config';
import { prisma } from './database/prismaClient';
import { createLogger } from './shared/logging/logger';

const log = createLogger('server');

function start(): void {
  // Touch the validated DB config so a missing DATABASE_URL fails fast at boot.
  void databaseConfig.url;

  initSentry();

  const app = createApp();
  const port = Number(process.env.PORT ?? 4000);

  const server: Server = app.listen(port, () => {
    log.info('HelixTrace backend started', {
      event: 'SERVER_STARTED',
      metadata: {
        port,
        env: process.env.NODE_ENV ?? 'development',
        docs: `http://localhost:${port}/docs`,
      },
    });
  });

  registerShutdown(server);
}

function registerShutdown(server: Server): void {
  const shutdown = (signal: string): void => {
    log.info('Shutdown signal received', { event: 'SERVER_STOPPING', metadata: { signal } });
    server.close(() => {
      void prisma
        .$disconnect()
        .catch((err) => log.error('Error during Prisma disconnect', { metadata: { err: String(err) } }))
        .finally(() => process.exit(0));
    });

    // Force-exit if connections do not drain in time.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
