# HelixTrace — Frontend Folder Structure

React + Redux Toolkit (RTK). Feature-based organization: each top-level concern
(`components`, `pages`, `services`, `hooks`, `types`) is split into per-module
subfolders that mirror the backend modules.

## Tree

```text
frontend/
├── package.json
└── src/
    ├── components/                  # Reusable UI components
    │   ├── common/                  # Shared/presentational components (buttons, tables, layout)
    │   ├── auth/
    │   ├── user/
    │   ├── workspace/
    │   ├── sca/
    │   ├── sbom/
    │   ├── dependency-graph/
    │   ├── vulnerability/
    │   ├── reporting/
    │   └── notification/
    │
    ├── pages/                       # Route-level screens (one subfolder per module)
    │   ├── auth/
    │   ├── user/
    │   ├── workspace/
    │   ├── sca/
    │   ├── sbom/
    │   ├── dependency-graph/
    │   ├── vulnerability/
    │   ├── reporting/
    │   └── notification/
    │
    ├── services/                    # API clients (HTTP calls to the backend) per module
    │   ├── auth/
    │   ├── user/
    │   ├── workspace/
    │   ├── sca/
    │   ├── sbom/
    │   ├── dependency-graph/
    │   ├── vulnerability/
    │   ├── reporting/
    │   └── notification/
    │
    ├── hooks/                       # Custom React hooks per module
    │   ├── auth/
    │   ├── user/
    │   ├── workspace/
    │   ├── sca/
    │   ├── sbom/
    │   ├── dependency-graph/
    │   ├── vulnerability/
    │   ├── reporting/
    │   └── notification/
    │
    ├── types/                       # TypeScript types/interfaces per module
    │   ├── auth/
    │   ├── user/
    │   ├── workspace/
    │   ├── sca/
    │   ├── sbom/
    │   ├── dependency-graph/
    │   ├── vulnerability/
    │   ├── reporting/
    │   └── notification/
    │
    ├── redux/                       # Redux Toolkit store + slices
    │   ├── store.ts                 # configureStore — registers all 9 slices
    │   └── slices/
    │       ├── authSlice.ts
    │       ├── userSlice.ts
    │       ├── workspaceSlice.ts
    │       ├── scaSlice.ts
    │       ├── sbomSlice.ts
    │       ├── dependencyGraphSlice.ts
    │       ├── vulnerabilitySlice.ts
    │       ├── reportingSlice.ts
    │       └── notificationSlice.ts
    │
    ├── lib/                         # Third-party wrappers / shared config (e.g. axios instance)
    └── utils/                       # Generic helpers (formatting, constants, guards)
```

## Layout conventions

| Folder        | Responsibility                                                        |
| ------------- | -------------------------------------------------------------------- |
| `components/` | Reusable presentational + container components. `common/` holds cross-module UI. |
| `pages/`      | Route-level screens wired to routing; compose components + hooks.     |
| `services/`   | API layer — functions that call the backend REST API (`/api/v1/...`). |
| `hooks/`      | Reusable stateful logic; typically wrap services + RTK selectors/dispatch. |
| `types/`      | Shared TypeScript contracts mirroring backend DTOs.                   |
| `redux/`      | RTK store config and one feature slice per module.                    |
| `lib/`        | Configured third-party clients (HTTP client, etc.).                   |
| `utils/`      | Framework-agnostic helpers.                                           |

## Modules

Per-module subfolders exist under `components`, `pages`, `services`, `hooks`, and
`types` for: **auth, user, workspace, sca, sbom, dependency-graph, vulnerability,
reporting, notification** (`components/common/` is the shared bucket).

## State management

`redux/store.ts` configures the RTK store and registers all nine feature slices
in `redux/slices/`. Each slice owns its module's client-side state.

## Data flow

```text
page  →  hook  →  service (HTTP)  →  backend /api/v1/*
  ↑                                        │
  └──────  redux slice (state)  ←──────────┘
```

## Notes

- Most leaf folders currently hold a `.gitkeep` placeholder — the structure is
  scaffolded ahead of implementation.
- The slice files (`*Slice.ts`) and `store.ts` are the only non-placeholder
  source files present so far.
- The folder set mirrors the original nine backend modules. The backend later
  added dedicated **role** and **permission** modules; if the frontend needs
  admin screens for RBAC, add matching `role/` and `permission/` subfolders under
  `components`, `pages`, `services`, `hooks`, and `types`, plus `roleSlice.ts` /
  `permissionSlice.ts` in `redux/slices/`.
```
