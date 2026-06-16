# reporting module

Generates and exports security reports for workspaces and scans.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (report compilation)
- `dao/` — Database access (report records)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
