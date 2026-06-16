# auth module

Handles authentication: login, logout, token issuance, and session management.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (token generation, credential verification)
- `dao/` — Database access (sessions, refresh tokens)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
