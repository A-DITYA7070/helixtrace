# sca module

Software Composition Analysis — scans dependencies for known vulnerabilities and license issues.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (scan orchestration)
- `dao/` — Database access (scan records)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
