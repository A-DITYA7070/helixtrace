# notification module

Sends and manages notifications for scan results, vulnerability alerts, and system events.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (notification dispatch)
- `dao/` — Database access (notification records)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
