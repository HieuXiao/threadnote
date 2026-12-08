# ThreadNote

ThreadNote is a local-first visual knowledge management desktop application for organizing notes, images, documents, and attachments on an infinite canvas with interconnected visual threads.

## Technology Stack

| Layer                | Technology                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------- |
| Desktop Framework    | [Tauri 2](https://v2.tauri.app/)                                                          |
| Frontend             | [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (strict mode) |
| Build Tool           | [Vite](https://vite.dev/)                                                                 |
| Styling              | [Tailwind CSS](https://tailwindcss.com/)                                                  |
| Canvas Engine        | [Konva.js](https://konvajs.org/) + [React Konva](https://konvajs.org/docs/react/)         |
| State Management     | [Zustand](https://zustand-demo.pmnd.rs/)                                                  |
| Database             | SQLite via `@tauri-apps/plugin-sql` (`tauri-plugin-sql`)                                  |
| Desktop Capabilities | Tauri 2 Filesystem (`plugin-fs`) & Native Dialog (`plugin-dialog`)                        |
| Backend              | [Rust](https://www.rust-lang.org/)                                                        |
| Package Manager      | npm                                                                                       |

## Prerequisites

Target operating system: **Windows 10 / 11**.

- **Node.js** (LTS or newer) and **npm**
- **Rust** toolchain (`stable-x86_64-pc-windows-msvc` via `rustup`)
- **Microsoft C++ Build Tools** (Visual Studio _Desktop development with C++_ workload)
- **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11)

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for detailed Windows setup instructions.

## Installation

```powershell
git clone https://github.com/HieuXiao/threadnote.git
cd threadnote
npm install
```

Optionally copy the environment template:

```powershell
Copy-Item .env.example .env
```

## Development Commands

```powershell
# Launch the full Tauri 2 desktop application with Vite HMR
npm run tauri:dev

# Run the Vite frontend dev server only
npm run dev

# TypeScript strict validation
npm run typecheck

# ESLint validation
npm run lint

# Prettier format check / auto-format
npm run format:check
npm run format

# Rust compilation check and tests
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

## Build Commands

```powershell
# Frontend production bundle (typecheck + Vite build -> dist/)
npm run build

# Full native desktop application build (src-tauri/target/release/bundle/)
npm run tauri:build
```

## Project Structure

```text
threadnote/
├── docs/                        # Architecture & development documentation
│   ├── DEVELOPMENT.md           # Windows 10/11 environment setup guide
│   └── STORAGE_ARCHITECTURE.md  # Local-first Data Directory architecture
├── public/                      # Static public files served as-is
├── src/                         # React + TypeScript frontend
│   ├── assets/                  # Bundled static assets (SVG/icons)
│   ├── components/              # Shared reusable UI components
│   ├── features/                # Feature modules (canvas, notes, threads, etc.)
│   ├── hooks/                   # Reusable React hooks
│   ├── layouts/                 # Application window and shell layouts
│   ├── lib/                     # Core frontend utilities & typed env config
│   ├── services/                # Tauri IPC, storage, and database boundaries
│   ├── stores/                  # Zustand state stores
│   ├── types/                   # Shared TypeScript contracts
│   ├── utils/                   # Pure helper functions
│   ├── App.tsx                  # Root React component
│   ├── index.css                # Tailwind CSS entry stylesheet
│   └── main.tsx                 # Frontend bootstrap entry point
├── src-tauri/                   # Rust backend & Tauri 2 desktop shell
│   ├── capabilities/            # Tauri 2 least-privilege capability manifests
│   ├── icons/                   # Desktop application icons
│   ├── src/
│   │   ├── storage/             # Local-first Data Directory boundary definitions
│   │   ├── lib.rs               # Tauri builder & plugin registration
│   │   └── main.rs              # Native Windows entry point
│   ├── build.rs                 # Tauri build script
│   ├── Cargo.toml               # Rust dependencies and crate metadata
│   └── tauri.conf.json          # Tauri 2 application configuration
├── .env.example                 # Frontend environment variable template
├── eslint.config.js             # ESLint flat configuration
├── package.json                 # npm scripts and dependencies
├── tsconfig.json                # TypeScript project references (strict mode)
└── vite.config.ts               # Vite + Tailwind + Tauri dev configuration
```

## Architecture Overview

ThreadNote follows a local-first desktop architecture split cleanly across two layers:

- **Frontend (React + Konva + Zustand)**: Renders the UI and future infinite visual canvas, manages client state with Zustand, and communicates with native capabilities exclusively through typed service boundaries in `src/services/`.
- **Backend (Tauri 2 + Rust + SQLite)**: Manages native desktop windows, file dialogs, scoped filesystem access, and local SQLite persistence via Tauri 2 plugins (`tauri-plugin-dialog`, `tauri-plugin-fs`, `tauri-plugin-sql`).
- **User-Defined Data Directory**: All persistent user data (SQLite database, board metadata, notes, images, documents, attachments, backups, and workspace config) will live exclusively inside a folder selected by the user — never hardcoded and never stored inside the application installation directory.

For full details on storage layout and filesystem security boundaries, see [docs/STORAGE_ARCHITECTURE.md](docs/STORAGE_ARCHITECTURE.md).
