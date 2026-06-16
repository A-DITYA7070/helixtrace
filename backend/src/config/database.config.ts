// Database configuration — environment-driven; credentials loaded from env vars only.
// Never hardcode credentials. Server refuses to start if required vars are absent.

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function optionalEnvInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed)) throw new Error(`Environment variable ${key} must be a valid integer`);
  return parsed;
}

export interface DatabaseConfig {
  // Full Prisma-compatible connection string — postgres://user:pass@host:port/dbname
  url: string;
  pool: {
    min:            number;
    max:            number;
    acquireTimeout: number; // ms — max wait before giving up on a connection
    idleTimeout:    number; // ms — how long an idle connection stays open
  };
}

export function loadDatabaseConfig(): DatabaseConfig {
  return {
    url: requireEnv('DATABASE_URL'),
    pool: {
      min:            optionalEnvInt('DB_POOL_MIN', 2),
      max:            optionalEnvInt('DB_POOL_MAX', 10),
      acquireTimeout: optionalEnvInt('DB_POOL_ACQUIRE_TIMEOUT_MS', 30_000),
      idleTimeout:    optionalEnvInt('DB_POOL_IDLE_TIMEOUT_MS',    600_000),
    },
  };
}

// Validated at module load — process exits immediately on missing credentials
export const databaseConfig: DatabaseConfig = loadDatabaseConfig();
