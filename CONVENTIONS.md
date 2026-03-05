# PGPilot Engineering Conventions

This document outlines the coding standards, patterns, and best practices for PGPilot. The project is a Tauri desktop application: the **frontend** is React + Vite, and the **backend** is a Rust process embedded directly into the Tauri binary.

---

## Project Structure

```
frontend/
├── src/                        # React / TypeScript application
│   ├── assets/                 # Static assets (images, global CSS, etc.)
│   ├── components/             # Global, reusable UI components (Button, Modal, Tooltip…)
│   ├── hooks/                  # Global custom React hooks
│   ├── lib/                    # Shared utilities and formatters
│   ├── routes/                 # TanStack Router file-based route tree
│   ├── store/                  # Zustand global state stores
│   ├── types/                  # Global TypeScript types and interfaces
│   ├── utils/                  # Global helper functions
│   └── features/               # Feature-specific modules (domain-driven)
│       └── [feature]/
│           ├── components/     # Feature-local components
│           ├── hooks/          # Feature-local custom hooks
│           ├── api/            # TanStack Query hooks — invoke() calls go here
│           └── utils/          # Feature-local helpers
│
└── src-tauri/                  # Tauri + Rust project (the embedded backend)
    └── src/
        ├── main.rs             # Entry point — registers Tauri commands, manages app state
        ├── state.rs            # AppState: Arc<DashMap<Uuid, PgPool>> shared across commands
        ├── error.rs            # AppError enum — must impl Serialize for IPC return types
        ├── connections.rs      # Tauri commands: list_connections, create_connection, test_connection
        ├── explorer.rs         # Tauri commands: list_databases, list_schemas, list_objects
        └── queries.rs          # Tauri commands: execute_query
```

---

## Tauri IPC Conventions

### How the frontend calls the backend

All backend communication goes through **Tauri IPC** via `@tauri-apps/api/tauri`'s `invoke()`. There is no HTTP server, no `axios`, and no network ports at runtime.

```ts
import { invoke } from '@tauri-apps/api/tauri'

// ✅ Correct — call a Rust command directly
const result = await invoke<QueryResult>('execute_query', {
  connectionId,
  query,
})
```

### Where to put invoke() calls

All `invoke()` calls **must** live inside a TanStack Query `queryFn` or `mutationFn` — inside the `features/[feature]/api/` folder. Components never call `invoke()` directly.

```ts
// features/editor/api/queries.ts — ✅ Good
export function useExecuteQuery() {
  return useMutation({
    mutationFn: (req: QueryRequest): Promise<QueryResult> =>
      invoke('execute_query', { connectionId: req.connection_id, query: req.query }),
  })
}
```

```tsx
// SomeComponent.tsx — ❌ Bad: invoke() must not appear in components
import { invoke } from '@tauri-apps/api/tauri'
const result = await invoke('execute_query', { ... }) // DON'T DO THIS
```

### Tauri command argument naming

Tauri serializes IPC arguments using **camelCase** on the TypeScript side, and maps them to **snake_case** function parameters on the Rust side automatically.

```ts
// TypeScript (camelCase keys)
invoke('list_schemas', { connectionId: '...', database: '...' })
```

```rust
// Rust function signature (snake_case params)
#[tauri::command]
pub async fn list_schemas(connection_id: Uuid, database: String, state: State<'_, AppState>) -> ...
```

### Registering new Tauri commands

Any new `#[tauri::command]` function **must** be added to the `invoke_handler` macro in `src-tauri/src/main.rs`:

```rust
.invoke_handler(tauri::generate_handler![
    connections::test_connection,
    connections::create_connection,
    connections::list_connections,
    explorer::list_databases,
    explorer::list_schemas,
    explorer::list_objects,
    queries::execute_query,
    // 👈 Add new commands here
])
```

---

## Rust Backend Conventions

### Error Handling

All Tauri command errors must be serializable to be returned to the frontend. Use `AppError` from `error.rs`, which implements both `std::fmt::Display` and `Serialize`.

```rust
// ✅ Return Result<T, AppError> from every command
#[tauri::command]
pub async fn my_command(...) -> Result<MyResponse, AppError> { ... }
```

Never return raw `sqlx::Error` or `anyhow::Error` directly — always convert via the `From` impls on `AppError` or use the `?` operator.

### AppState

`AppState` is registered with Tauri via `.manage(AppState::new())` and injected into commands via `state: State<'_, AppState>`. It holds an `Arc<DashMap<Uuid, PgPool>>` — a concurrent map of live connection pools keyed by their session UUID.

- **Do not** clone pools out of the map; always use a short-lived reference via `.get()`.
- **Do not** store request-scoped data in `AppState`.

### Module structure

Each domain area gets its own file in `src-tauri/src/`:
- Models/structs (request & response shapes) live alongside the command functions in the same file.
- Keep command handlers focused — extract complex logic into helper functions within the same file.

---

## React & File Best Practices

- **Functional Components:** Use function components and hooks exclusively. Avoid class components.
- **Default vs. Named Exports:** Prefer named exports for components and utility functions. Route components (TanStack Router) use `export const Route = createFileRoute(...)`.
- **File Extension:** Use `.tsx` for components and `.ts` for plain logic, hooks, or types.
- **Component Structure:** Keep components small and single-responsibility. Extract complex logic into custom hooks.

---

## Tailwind CSS Conventions

- **Utility-First:** Prefer utility classes over custom CSS.
- **Component Extraction:** If a class combination is repeated heavily, abstract it into a React component (e.g., `<Button variant="primary">`) rather than using `@apply`.
- **Dynamic Classes:** Use `clsx` + `tailwind-merge` (via a `cn()` helper) when merging dynamic class names.

---

## State Management: Zustand

- Use Zustand for **client-side UI state** (active connection, selected schema, panels, etc.).
- **Never** use Zustand for server data — use TanStack Query.
- Use selector functions to avoid unnecessary re-renders:

```tsx
// ✅ Good — only re-renders when activeConnectionId changes
const activeConnectionId = useIdeStore((s) => s.activeConnectionId)
```

---

## Data Fetching: TanStack Query

- All `invoke()` calls are wrapped in TanStack Query hooks inside `features/[feature]/api/`.
- Use **query key factories** to keep keys consistent:

```ts
export const explorerQueryKeys = {
  all: ['explore'] as const,
  databases: (connectionId: string) => [...explorerQueryKeys.all, connectionId, 'databases'] as const,
  schemas: (connectionId: string, db: string) => [...explorerQueryKeys.all, connectionId, db, 'schemas'] as const,
}
```

- Set sensible `staleTime` to avoid unnecessary re-fetches (explorer data can be stale for minutes; query results should generally not be cached).
- Prefer `queryOptions()` for read queries and `useMutation()` for write operations.

---

## Routing: TanStack Router

- **File-Based Routing:** All routes live in `src/routes/`. Follow the TanStack Router file naming convention.
- Use router `loader` functions combined with `queryClient.ensureQueryData` to pre-load data before a route component mounts.
- Use **search params** for shareable/bookmarkable UI state (filters, active tab, selected schema).

---

## Naming Conventions

| Entity | Convention | Example |
|---|---|---|
| Components & files | PascalCase | `QueryWorkspace.tsx` |
| Hooks | camelCase + `use` prefix | `useExecuteQuery.ts` |
| Variables & functions | camelCase | `formatDuration` |
| Types & interfaces | PascalCase | `ConnectionResponse` |
| Global constants | UPPER_SNAKE_CASE | `MAX_POOL_SIZE` |
| Tauri commands (Rust) | snake_case | `execute_query` |
| Tauri invoke keys (TS) | camelCase | `connectionId` |

---

## Code Quality

- **TypeScript Strictness:** Keep strict mode enabled. Avoid `any` — use `unknown` or proper interfaces.
- **Linting:** Adhere to the ESLint config. Format on save with Prettier.
- **Console Logs:** Remove `console.log` before committing.
- **Rust Warnings:** Address all `cargo check` warnings before committing Rust changes.
