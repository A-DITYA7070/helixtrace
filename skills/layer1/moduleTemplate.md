# Module Template

## Purpose

Defines the standard structure and implementation rules for every module.

All modules must follow this template.

---

# Architectural Style

Modular Monolith

Each business capability must be implemented as a module.

Examples:

* Authentication
* User Management
* SCA
* SBOM
* Vulnerability Management

---

# Module Structure

```text
modules/<module-name>/

├── controllers/
├── services/
├── dao/
├── routes/
├── validators/
├── dto/
├── tests/
└── README.md
```

---

# Module Ownership

Business functionality belongs under:

```text
src/modules/
```

Shared reusable functionality belongs under:

```text
src/shared/
```

Avoid introducing new top-level folders without architectural review.

---

# Dependency Direction

Allowed:

```text
Controller
    ↓
Service
    ↓
DAO
    ↓
Database
```

Forbidden:

```text
Controller → DAO
Controller → Database

Service → Controller

DAO → Service
DAO → Controller
```

---

# Layer Responsibilities

## controllers

Responsible for:

* Request handling
* Response generation
* Calling services

Must not contain:

* Business logic
* Database access

---

## services

Responsible for:

* Business logic
* Workflow orchestration
* Business validation

Must not contain:

* HTTP handling
* Database access

---

## dao

Responsible for:

* Database access
* Persistence logic

Must not contain:

* Business logic

---

## routes

Responsible for:

* Route definitions
* Middleware binding

Must not contain:

* Business logic

---

## validators

Responsible for:

* Request validation
* Schema validation

---

## dto

Responsible for:

* Request DTOs
* Response DTOs

---

# Routing Strategy

Routes belong to the module.

Examples:

```text
modules/auth/routes/
modules/user/routes/
modules/sca/routes/
```

Application startup performs route registration.

Example:

```ts
registerAuthRoutes();
registerUserRoutes();
registerScaRoutes();
```

---

# Shared vs Module Decision

Use shared when:

* Reused across multiple modules

Keep inside module when:

* Used only by that module

Default decision:

Keep code inside the module first.

Promote to shared only after proven reuse.

---

# Database Usage Rules

Database models are the source of truth for persistence.

Location:

```text
src/database/models/
```

Requirements:

* Reuse existing models whenever possible.
* Reuse existing relationships whenever possible.
* Avoid creating duplicate entities representing the same business concept.
* New models require architectural justification.
* Schema changes must be implemented through migrations.

Do Not:

* Create module-specific database models.
* Duplicate existing entities.
* Modify schema directly.

Naming Standards:

* Models use PascalCase.
* Tables follow existing schema naming conventions.

---

# Shared Framework Usage

Reuse existing shared frameworks.

Use:

```text
src/shared/logging/
src/shared/errors/
src/shared/types/
src/shared/constants/
```

Do not create duplicate implementations inside modules.

---

## Logging

Use the shared logger.

Preferred Usage:

```ts
logger.trace(message, metadata);
logger.debug(message, metadata);
logger.info(message, metadata);
logger.warn(message, metadata);
logger.error(message, metadata);
```

Use audit logging for:

* Authentication Events
* Authorization Events
* Administrative Actions
* Security Events

Example:

```ts
auditLogger.logAuthenticationEvent(...);
```

Requirements:

* Include relevant metadata.
* Support correlationId and requestId.
* Never log passwords, tokens, secrets, session identifiers, or PII.
* Do not use console.log().

---

## Error Handling

Use the shared error framework.

Throw typed errors from services.

Examples:

```ts
throw new ValidationError(...);

throw new AuthenticationError(...);

throw new AuthorizationError(...);

throw new NotFoundError(...);

throw new ConflictError(...);
```

Avoid:

```ts
throw new Error(...);
```

for business scenarios.

Requirements:

* Services throw business errors.
* Controllers do not perform business error handling.
* Global error middleware generates responses.
* Preserve stack traces internally.
* Preserve root causes internally.

Use centralized:

* HTTP_STATUS
* ErrorCodes
* ERROR_MESSAGES

Avoid hardcoded values.

---

# Module Creation Checklist

1. Create module folder.
2. Create standard module structure.
3. Define routes.
4. Define DTOs.
5. Define validators.
6. Implement service layer.
7. Implement DAO layer.
8. Integrate shared logging.
9. Integrate shared error handling.
10. Register module routes.
11. Add tests.
12. Update module README.
