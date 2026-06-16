# sbom module

Software Bill of Materials — generation, storage, and export of SBOM documents.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (SBOM generation)
- `dao/` — Database access (SBOM records)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
