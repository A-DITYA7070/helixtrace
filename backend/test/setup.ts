/**
 * setup.ts — Mocha global setup. Runs before any spec (see .mocharc.json).
 *
 * Provides safe defaults for env-driven config modules so unit tests never
 * depend on a real .env. NODE_ENV=test also disables Swagger mounting in the app.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-only-secret';
// Keep test output clean: no console/file logging during the suite.
process.env.LOG_TO_CONSOLE = process.env.LOG_TO_CONSOLE ?? 'false';
process.env.LOG_TO_FILE = process.env.LOG_TO_FILE ?? 'false';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://helixtrace:helixtrace@localhost:5432/helixtrace?schema=public';
