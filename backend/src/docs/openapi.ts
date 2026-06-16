/**
 * openapi.ts — OpenAPI 3.0 document served through swagger-ui-express.
 *
 * Single source of truth for the API contract surfaced at /docs. Regenerated to
 * swagger-output.json by `npm run swagger:gen` (predev / prebuild).
 */

const port = process.env.PORT ?? '4000';

const bearer = [{ bearerAuth: [] as string[] }];

export const openapiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'HelixTrace API',
    version: '0.1.0',
    description:
      'SCA / SBOM / vulnerability management platform. All responses follow the ' +
      'shared success/error envelope. Protected routes use a Bearer access token; ' +
      'obtain one via POST /api/v1/auth/login.',
  },
  servers: [{ url: `http://localhost:${port}`, description: 'Local development' }],
  tags: [
    { name: 'System', description: 'Health and service metadata' },
    { name: 'Auth', description: 'Authentication, sessions, password lifecycle' },
    { name: 'Users', description: 'User management and self-service profile' },
    { name: 'Roles', description: 'Role management and user-role assignment' },
    { name: 'Permissions', description: 'Features and role-feature assignment' },
  ],
  paths: {
    '/': {
      get: { tags: ['System'], summary: 'Service metadata', responses: { '200': { description: 'Reachable' } } },
    },
    '/api/v1/health': {
      get: {
        tags: ['System'],
        summary: 'Liveness + database connectivity check',
        responses: {
          '200': {
            description: 'Healthy',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' } } },
          },
          '500': {
            description: 'Database unreachable',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },

    // ── Auth ─────────────────────────────────────────────────────────
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user (assigned the USER role) and start a session',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } } },
        responses: { '201': { description: 'Registered + authenticated' }, '409': { description: 'Username/email taken' } },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate with username/email + password',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
        responses: {
          '200': { description: 'Tokens issued', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          '401': { description: 'Invalid credentials / locked / disabled' },
          '429': { description: 'Rate limited' },
        },
      },
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate the refresh token and issue a new access token',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshRequest' } } } },
        responses: { '200': { description: 'New token pair' }, '401': { description: 'Invalid/expired refresh token' } },
      },
    },
    '/api/v1/auth/logout': {
      post: { tags: ['Auth'], summary: 'Revoke the current session', security: bearer, responses: { '200': { description: 'Logged out' }, '401': { description: 'Unauthenticated' } } },
    },
    '/api/v1/auth/logout-all': {
      post: { tags: ['Auth'], summary: 'Revoke all sessions for the user', security: bearer, responses: { '200': { description: 'All sessions revoked' } } },
    },
    '/api/v1/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset token (no account enumeration)',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ForgotPasswordRequest' } } } },
        responses: { '200': { description: 'Acknowledged' } },
      },
    },
    '/api/v1/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password with a token; revokes all sessions',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ResetPasswordRequest' } } } },
        responses: { '200': { description: 'Password reset' }, '400': { description: 'Invalid/expired token' } },
      },
    },
    '/api/v1/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change password (verifies current); revokes existing sessions',
        security: bearer,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ChangePasswordRequest' } } } },
        responses: { '200': { description: 'Password changed' }, '401': { description: 'Current password incorrect' } },
      },
    },

    // ── Users ────────────────────────────────────────────────────────
    '/api/v1/users/me': {
      get: { tags: ['Users'], summary: 'Get my profile', security: bearer, responses: { '200': { description: 'Profile' } } },
      patch: { tags: ['Users'], summary: 'Update my profile (firstName/lastName/metadata)', security: bearer, responses: { '200': { description: 'Updated' } } },
    },
    '/api/v1/users/me/metadata': {
      get: { tags: ['Users'], summary: 'Get my metadata', security: bearer, responses: { '200': { description: 'Metadata' } } },
      patch: { tags: ['Users'], summary: 'Replace my metadata', security: bearer, responses: { '200': { description: 'Updated' } } },
    },
    '/api/v1/users': {
      get: { tags: ['Users'], summary: 'List users (USER_VIEW)', security: bearer, responses: { '200': { description: 'List' }, '403': { description: 'Forbidden' } } },
      post: { tags: ['Users'], summary: 'Create a user (USER_CREATE)', security: bearer, responses: { '201': { description: 'Created' } } },
    },
    '/api/v1/users/{id}': {
      get: { tags: ['Users'], summary: 'Get user (USER_VIEW)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'User' }, '404': { description: 'Not found' } } },
      patch: { tags: ['Users'], summary: 'Update user (USER_UPDATE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' } } },
    },

    '/api/v1/users/{id}/disable': {
      post: { tags: ['Users'], summary: 'Disable a user (USER_DISABLE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Disabled' } } },
    },
    '/api/v1/users/{id}/enable': {
      post: { tags: ['Users'], summary: 'Enable a user (USER_DISABLE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Enabled' } } },
    },

    // ── Roles ────────────────────────────────────────────────────────
    '/api/v1/roles': {
      get: { tags: ['Roles'], summary: 'List roles (ROLE_VIEW)', security: bearer, responses: { '200': { description: 'List' } } },
      post: { tags: ['Roles'], summary: 'Create role (ROLE_CREATE)', security: bearer, responses: { '201': { description: 'Created' } } },
    },
    '/api/v1/roles/{roleId}/users/{userId}': {
      post: { tags: ['Roles'], summary: 'Assign role to user (ROLE_ASSIGN)', security: bearer, parameters: [{ name: 'roleId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Assigned' } } },
      delete: { tags: ['Roles'], summary: 'Remove role from user (ROLE_ASSIGN)', security: bearer, parameters: [{ name: 'roleId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Removed' } } },
    },

    '/api/v1/roles/{id}': {
      get: { tags: ['Roles'], summary: 'Get role (ROLE_VIEW)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Role' }, '404': { description: 'Not found' } } },
      patch: { tags: ['Roles'], summary: 'Update role (ROLE_UPDATE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Roles'], summary: 'Delete role (ROLE_DELETE); system roles cannot be deleted', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Deleted' }, '409': { description: 'System role' } } },
    },
    '/api/v1/roles/users/{userId}': {
      get: { tags: ['Roles'], summary: "List a user's roles (ROLE_VIEW)", security: bearer, parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Roles' } } },
    },

    // ── Permissions ──────────────────────────────────────────────────
    '/api/v1/permissions/features': {
      get: { tags: ['Permissions'], summary: 'List features (FEATURE_VIEW)', security: bearer, responses: { '200': { description: 'List' } } },
      post: { tags: ['Permissions'], summary: 'Create feature (FEATURE_CREATE)', security: bearer, responses: { '201': { description: 'Created' } } },
    },
    '/api/v1/permissions/features/{id}': {
      get: { tags: ['Permissions'], summary: 'Get feature (FEATURE_VIEW)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Feature' }, '404': { description: 'Not found' } } },
      patch: { tags: ['Permissions'], summary: 'Update feature (FEATURE_UPDATE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Permissions'], summary: 'Delete feature (FEATURE_DELETE)', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Deleted' } } },
    },
    '/api/v1/permissions/roles/{roleId}/features/{featureId}': {
      post: { tags: ['Permissions'], summary: 'Assign feature to role (FEATURE_ASSIGN)', security: bearer, parameters: [{ name: 'roleId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'featureId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Assigned' } } },
      delete: { tags: ['Permissions'], summary: 'Remove feature from role (FEATURE_ASSIGN)', security: bearer, parameters: [{ name: 'roleId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'featureId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Removed' } } },
    },
    '/api/v1/permissions/roles/{roleId}/features': {
      get: { tags: ['Permissions'], summary: "List a role's features (FEATURE_VIEW)", security: bearer, parameters: [{ name: 'roleId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'List' } } },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['identifier', 'password'],
        properties: {
          identifier: { type: 'string', example: 'aditya', description: 'Username or email' },
          password: { type: 'string', example: 'aditya' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['username', 'email', 'password'],
        properties: {
          username: { type: 'string', example: 'bob' },
          email: { type: 'string', example: 'bob@example.com' },
          password: { type: 'string', example: 'a-strong-password' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
        },
      },
      RefreshRequest: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } },
      ForgotPasswordRequest: { type: 'object', required: ['email'], properties: { email: { type: 'string' } } },
      ResetPasswordRequest: { type: 'object', required: ['token', 'newPassword'], properties: { token: { type: 'string' }, newPassword: { type: 'string' } } },
      ChangePasswordRequest: { type: 'object', required: ['currentPassword', 'newPassword'], properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string' } } },
      AuthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          statusCode: { type: 'integer', example: 200 },
          data: {
            type: 'object',
            properties: {
              user: { type: 'object' },
              sessionId: { type: 'string' },
              tokens: {
                type: 'object',
                properties: {
                  tokenType: { type: 'string', example: 'Bearer' },
                  accessToken: { type: 'string' },
                  accessTokenExpiresIn: { type: 'integer', example: 86400 },
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
      },
      HealthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          statusCode: { type: 'integer', example: 200 },
          data: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'healthy' },
              database: { type: 'string', example: 'up' },
              uptimeSeconds: { type: 'number', example: 12.34 },
            },
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          statusCode: { type: 'integer', example: 403 },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'AUTHORIZATION_ERROR' },
              message: { type: 'string', example: 'Access denied.' },
              correlationId: { type: 'string' },
            },
            required: ['code', 'message', 'correlationId'],
          },
        },
        required: ['success', 'statusCode', 'error'],
      },
    },
  },
} as const;
