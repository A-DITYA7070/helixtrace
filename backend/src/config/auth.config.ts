/**
 * auth.config.ts — Environment-driven authentication configuration.
 *
 * Token lifetimes, the JWT secret, account-lockout thresholds, and password-reset
 * expiry are all sourced from the environment. Nothing security-sensitive is
 * hardcoded; the process refuses to start if JWT_SECRET is absent.
 */

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnvInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw || raw.trim() === '') return fallback;
  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed)) throw new Error(`Environment variable ${key} must be an integer`);
  return parsed;
}

const isProd = (process.env.NODE_ENV ?? 'development') === 'production';

export interface AuthConfig {
  jwt: {
    secret: string;
    issuer: string;
    audience: string;
    /** Access-token lifetime in seconds. Prod default 1h, otherwise 24h. */
    accessTtlSeconds: number;
  };
  refresh: {
    /** Refresh-token lifetime in seconds. Default 72h. */
    ttlSeconds: number;
  };
  lockout: {
    maxFailedAttempts: number;
    lockoutDurationMs: number;
  };
  passwordReset: {
    ttlSeconds: number;
  };
  password: {
    minLength: number;
  };
}

export function loadAuthConfig(): AuthConfig {
  return {
    jwt: {
      secret: requireEnv('JWT_SECRET'),
      issuer: process.env.JWT_ISSUER ?? 'helixtrace',
      audience: process.env.JWT_AUDIENCE ?? 'helixtrace-api',
      accessTtlSeconds: optionalEnvInt('JWT_ACCESS_TTL_SECONDS', isProd ? 3600 : 86_400),
    },
    refresh: {
      ttlSeconds: optionalEnvInt('REFRESH_TTL_SECONDS', 72 * 3600),
    },
    lockout: {
      maxFailedAttempts: optionalEnvInt('LOCKOUT_MAX_FAILED_ATTEMPTS', 5),
      lockoutDurationMs: optionalEnvInt('LOCKOUT_DURATION_MS', 15 * 60 * 1000),
    },
    passwordReset: {
      ttlSeconds: optionalEnvInt('PASSWORD_RESET_TTL_SECONDS', 30 * 60),
    },
    password: {
      minLength: optionalEnvInt('PASSWORD_MIN_LENGTH', 8),
    },
  };
}

export const authConfig: AuthConfig = loadAuthConfig();
