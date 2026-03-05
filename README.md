# PGPilot

PGPilot is a modern, cross-platform PostgreSQL IDE built with React, Vite, and Tauri.

## Tech Stack & Libraries

### UI
- **Framework**: [React](https://react.dev/) 19 & [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) 4
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Routing**: [@tanstack/react-router](https://tanstack.com/router)
- **Data Fetching**: [@tanstack/react-query](https://tanstack.com/query)
- **Editor**: [@monaco-editor/react](https://github.com/suren-atoyan/monaco-react) for SQL query editing
- **Forms**: [react-hook-form](https://react-hook-form.com/) & [zod](https://zod.dev/) for validation

### Desktop Integration
- **Desktop Shell**: [Tauri](https://tauri.app/) v1 — wraps the Vite frontend in a native desktop window
- **IPC**: [`@tauri-apps/api`](https://tauri.app/v1/guides/features/command/) — all backend calls go through `invoke()` to the embedded Rust process; there is **no HTTP server at runtime**
- **Tauri CLI**: `@tauri-apps/cli` v1 (devDependency)

### Backend (embedded via Tauri)
The Rust backend lives in `src-tauri/`. It is compiled directly into the desktop binary. See `src-tauri/Cargo.toml` for the full list; key crates include:
- **sqlx** (postgres, runtime-tokio-rustls) — async PostgreSQL driver
- **tokio** — async runtime
- **dashmap** — concurrent connection pool registry
- **serde / serde_json** — serialization for IPC payloads
- **uuid, chrono** — typed IDs and timestamps
- **anyhow** — ergonomic error handling

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [Rust toolchain](https://rustup.rs/) (Cargo, Rustc) — required to compile the embedded backend
- A running PostgreSQL instance (for testing connections)

### Installation

Install Node dependencies:

```bash
npm install
```

Rust dependencies are resolved automatically by Cargo when you first build/run.

---

## Running in Development

> **Important:** You should use Tauri's dev command, not the plain `npm run dev` command.
> `npm run dev` starts only the Vite dev server without the Rust process, meaning `invoke()` calls will fail.

Start both the Vite hot-reload server **and** the compiled Rust backend together:

```bash
npm run tauri:dev
```

This automatically:
1. Starts the Vite dev server at `http://localhost:5173`
2. Compiles and launches the Rust backend process
3. Opens the desktop window with full HMR support

---

## Building for Production

Build the optimized desktop application bundle (installer / executable):

```bash
npm run tauri:build
```

This will:
1. Run `tsc` and `vite build` to produce the frontend `dist/`
2. Compile the Rust backend in release mode
3. Bundle a platform-native installer into `src-tauri/target/release/bundle/`

---

## Other Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server only (no backend — IPC calls will not work) |
| `npm run build` | Build frontend assets only (`dist/`) |
| `npm run preview` | Preview the Vite production build in a browser |
| `npm run lint` | Run ESLint across the codebase |

---

## Project Layout

```
frontend/
├── src/                  # React / TypeScript application
│   ├── features/         # Feature modules (connections, editor, explorer)
│   │   └── [feature]/api/   # TanStack Query hooks — use invoke() to call Tauri commands
│   ├── store/            # Zustand global state
│   ├── routes/           # TanStack Router file-based routes
│   └── lib/              # Shared utilities
├── src-tauri/            # Tauri / Rust project
│   ├── src/
│   │   ├── main.rs       # Tauri builder — registers all commands
│   │   ├── state.rs      # AppState (shared DashMap of PgPools)
│   │   ├── error.rs      # AppError type (serializable for IPC)
│   │   ├── connections.rs # Commands: list_connections, create_connection, test_connection
│   │   ├── explorer.rs    # Commands: list_databases, list_schemas, list_objects
│   │   └── queries.rs    # Commands: execute_query
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
└── CONVENTIONS.md
```
