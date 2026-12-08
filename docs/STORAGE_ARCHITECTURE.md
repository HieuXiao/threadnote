# ThreadNote Local-First Storage Architecture

This document defines the planned storage architecture and filesystem access boundaries for ThreadNote.

## Core Principles

1. **Local-First Ownership**: All user knowledge data lives locally on the user's machine in a portable directory they control.
2. **User-Defined Data Directory**: ThreadNote never hardcodes a user data path. On first launch (or when switching workspaces), the user explicitly selects a Data Directory through the native OS folder picker (`@tauri-apps/plugin-dialog`).
3. **Separation from Installation Directory**: User data must **never** be written inside the application installation directory (`Program Files`, bundle resources, or executable directory). Application upgrades or uninstalls must leave user data untouched.
4. **Least-Privilege Filesystem Access**: The frontend WebView is not granted unrestricted filesystem permissions. Sensitive filesystem operations are bounded to the user-selected Data Directory and validated in the Rust backend.

## Planned Data Directory Layout

Inside the user-selected `<DataDirectory>`, ThreadNote organizes files into predictable subdirectories (defined in `src-tauri/src/storage/mod.rs` and `src/types/storage.ts`):

```text
<DataDirectory>/
├── database/              # SQLite database files (primary index, graph edges, metadata)
├── boards/                # Board-level metadata and canvas state artifacts
├── notes/                 # Note payloads and structured note content
├── assets/
│   ├── images/            # Imported images displayed on the canvas
│   ├── documents/         # PDFs, Office files, and text documents
│   └── attachments/       # Other binary attachments linked to notes
├── backups/               # Local snapshots and automated/manual backups
└── config/                # Workspace-level application configuration
```

## Architectural Boundaries

### 1. Application Pointer vs. User Data

- **Minimal OS App Config Pointer** (future): Only the pointer to the user's last selected Data Directory path (and window preferences) belongs in the OS-managed Tauri app config directory (`BaseDirectory::AppConfig`).
- **All User Data**: SQLite databases, boards, notes, media assets, backups, and workspace configuration live exclusively inside `<DataDirectory>`.

### 2. Rust Backend Boundary (`src-tauri/src/storage/mod.rs`)

- Canonical subdirectory names are declared in one place (`DATA_DIRECTORY_SUBDIRS`).
- `resolve_within_data_dir(root, relative)` enforces two invariants before any filesystem operation:
  - `root` must be an absolute path chosen by the user.
  - `relative` cannot be absolute, contain Windows drive prefixes, or traverse parent directories (`..`).
- Future Rust Tauri commands will perform directory initialization, attachment writes, backup creation, and path resolution through this boundary.

### 3. Tauri 2 Capabilities (`src-tauri/capabilities/default.json`)

The default window capability enables:

- `core:default`: Core Tauri window and IPC functionality.
- `dialog:default`: Native folder/file pickers so the user selects their Data Directory and imports files.
- `fs:default`: Base filesystem plugin registration without blanket wildcard read/write permissions. Runtime access to the user's Data Directory will be explicitly scoped after user selection or handled via Rust backend commands.
- `sql:default`: Tauri 2 SQLite plugin (`tauri-plugin-sql` with the `sqlite` feature) for connecting to the SQLite database stored inside `<DataDirectory>/database/`.

### 4. Frontend Boundary (`src/types/storage.ts` & `src/services/`)

- UI components and Konva canvas layers never construct raw OS file paths or call filesystem APIs directly.
- Frontend code interacts only with typed service modules in `src/services/` and shared contracts in `src/types/storage.ts`.
