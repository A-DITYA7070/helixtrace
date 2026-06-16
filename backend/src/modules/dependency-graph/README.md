# dependency-graph module

Builds and queries dependency graphs for scanned projects.

## Structure

- `controllers/` — HTTP request handling only
- `services/` — Business logic (graph construction and traversal)
- `dao/` — Database access (graph nodes and edges)
- `routes/` — Route definitions and middleware binding
- `validators/` — Request schema validation
- `dto/` — Request and response data transfer objects
- `tests/` — Module-scoped unit and integration tests
