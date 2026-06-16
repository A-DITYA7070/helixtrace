// Centralized user-facing error messages — generic, safe to expose to clients
export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid credentials.',
  ACCESS_DENIED: 'Access denied.',
  RESOURCE_NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_FAILED: 'Validation failed.',
  RESOURCE_CONFLICT: 'A conflict occurred with the current state of the resource.',
  INTERNAL_ERROR: 'An unexpected error occurred. Please try again later.',
} as const;

export type ErrorMessage = (typeof ERROR_MESSAGES)[keyof typeof ERROR_MESSAGES];
