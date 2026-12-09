<div align="center">

<h1>
  <img src="src/assets/threadnote-icon.svg" alt="ThreadNote" width="36" align="absmiddle" />
  ThreadNote
</h1>

**A visual knowledge management desktop application inspired by a physical corkboard and red-string investigation board.**<br />
Pin documents, images, code snippets, and todolists onto an infinite canvas, and link your ideas with physical gravity-draped threads.

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Konva](https://img.shields.io/badge/Konva-10-0D83CD?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-CE412B?style=flat-square&logo=rust&logoColor=white)

<!-- Add an application screenshot (recommended path: docs/assets/preview.png):
<br />
<img src="docs/assets/preview.png" alt="ThreadNote Workspace" width="100%" />
-->

</div>

---

## Concept

When researching complex topics or organizing long-term knowledge, linear text notes easily hide the relationships between ideas. People naturally remember information through **spatial layout** and **visual connections** — much like pinning notes, references, and scans onto a physical corkboard and connecting them with red string.

**ThreadNote** brings that tactile corkboard workflow to the desktop as a lightweight, **local-first** application — free from rigid mind-map trees or cloud lock-in. Place cards anywhere on an infinite surface and weave a visual network of knowledge the way you actually think.

---

## Current Features

### Infinite Corkboard Canvas

- Drag empty canvas (or use **2-finger touchpad swipe** / hold `Space`) to pan, **2-finger pinch** (or `Ctrl + Scroll`) to zoom toward the cursor, fit the entire board to screen (`Ctrl + 0`), and navigate via the interactive **Minimap**.
- Choose from 3 board surfaces: **Natural Cork**, **Cork + Grid**, and **Dot Paper**.
- Instant **Light Mode / Dark Mode** switching from the sidebar footer or Settings.

### 4 Focused Card Types

- **Doc** — Rich notes with optional attached document details.
- **Image** — Image-first photo frame designed for clarity; **hovering stationary over an image for 2 seconds** reveals a floating preview of the notes written for that image.
- **Code** — Dark monospace code card with language badge.
- **Todolist** — Interactive checklist items that can be toggled directly on the canvas.
- **Ergonomic Interactions**: hold the **title header** to move a card, **single-click the card body** to open the detail/editor modal, drag the bottom-right corner to resize, customize paper colors, and multi-select cards (`Shift + Click` / `Shift + Drag`).

### Physical Threads

- Drag directly from any card's **pushpin** to another card to pin a connection.
- Threads follow a taut **physical catenary curve** under uniform downward gravity.
- Configure each thread individually: render **behind cards (default)** or **in front of cards**, pick string colors, choose arrow direction (**One-way →**, **Two-way ↔**, **No Arrow**), and **Swap** endpoints cleanly.
- **Drag thread labels directly along the string** on the canvas or fine-tune placement with the position slider.

### Board Management & Settings

- Create, rename, **duplicate**, trash, and **drag-to-reorder boards** directly in the left sidebar.
- Instant board search (`Ctrl + K`) and full canvas **Undo / Redo** (`Ctrl + Z` / `Ctrl + Y`).
- **Settings Modal** with dedicated sections:
  - **Data Storage**: connects directly to **Windows File Explorer** to pick and open your user-defined **Data Directory**.
  - **Appearance**: Light/Dark theme, corkboard surface texture, default thread color, minimap, and shadow toggles.
  - **Trash**: retains deleted boards for **15 days** before permanent deletion, with one-click restore or permanent removal.

> **Local-First Per-Board Storage**: Every board is automatically saved inside its own folder under `<DataDirectory>/boards/<Board Name>/` with a readable `README.md`, individual Markdown notes in `notes/*.md`, real image files in `assets/`, and structured `board.json` layout metadata. Trashed boards are moved to `<DataDirectory>/trash/`.

---

## Interactions & Shortcuts

| Action / Shortcut       | Behavior                                         |
| ----------------------- | ------------------------------------------------ |
| **Hold card title bar** | Drag and reposition a note card                  |
| **Click card body**     | Open card details to edit title, content & color |
| **Hover image for 2s**  | Preview notes attached to an Image card          |
| **Drag pushpin**        | Pin a visual thread between two cards            |
| **Drag thread label**   | Slide a label along the connecting string        |
| **Click thread**        | Edit thread label, layer, color & direction      |
| `Shift + Drag`          | Box-select multiple cards (marquee)              |
| `Ctrl + K`              | Focus board search bar                           |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo canvas changes                       |
| `Ctrl + 0`              | Fit entire board to screen                       |
| `Delete` / `Backspace`  | Delete selected card(s) or thread                |

---

## Technology Stack

| Layer             | Technology                                                                                |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Desktop Framework | [Tauri 2](https://v2.tauri.app/) + [Rust](https://www.rust-lang.org/)                     |
| Frontend          | [React 19](https://react.dev/) + [TypeScript 6](https://www.typescriptlang.org/) (strict) |
| Canvas Engine     | [Konva.js](https://konvajs.org/) + [React Konva](https://konvajs.org/docs/react/)         |
| Styling           | [Tailwind CSS 4](https://tailwindcss.com/)                                                |
| State Management  | [Zustand 5](https://zustand-demo.pmnd.rs/)                                                |
| Native Plugins    | `@tauri-apps/plugin-dialog`, `plugin-fs`, `plugin-sql` (SQLite)                           |

---

## Installation & Development

### Prerequisites (Windows 10 / 11)

- **Node.js** (LTS or newer) and **npm**
- **Rust toolchain** (`stable-x86_64-pc-windows-msvc` via `rustup`)
- **Microsoft C++ Build Tools** (_Desktop development with C++_ workload)
- **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11)

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for detailed setup instructions.

### Getting Started

```powershell
git clone https://github.com/HieuXiao/threadnote.git
cd threadnote
npm install

# Launch the native Tauri 2 desktop application with Vite HMR
npm run tauri:dev
```

### Verification & Build Commands

```powershell
# TypeScript, ESLint, and Prettier checks
npm run typecheck
npm run lint
npm run format:check

# Rust backend checks and unit tests
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml

# Build native Windows desktop bundle / installer
npm run tauri:build
```

---

## Project Structure

```text
threadnote/
├── docs/                           # Setup & local-first storage documentation
│   ├── DEVELOPMENT.md
│   └── STORAGE_ARCHITECTURE.md
├── src/                            # React + TypeScript + Konva frontend
│   ├── assets/                     # ThreadNote brand icon
│   ├── components/
│   │   ├── canvas/                 # WorkspaceCanvas, CanvasControls, Minimap
│   │   ├── cards/                  # KonvaNoteCard (Doc, Image, Code, Todolist)
│   │   ├── common/                 # Icons, Modal, ToastStack
│   │   ├── sidebar/                # Collapsible sidebar with pointer board reordering
│   │   ├── threads/                # KonvaThreadLine & KonvaDraftThread
│   │   └── toolbar/                # MainToolbar
│   ├── features/
│   │   ├── connections/            # Catenary gravity geometry & ThreadEditorModal
│   │   ├── notes/                  # CardEditorModal
│   │   ├── search/                 # SearchPopover
│   │   └── settings/               # DataDirectorySetupScreen & SettingsModal (Data Storage, Theme, Trash)
│   ├── hooks/                      # useContainerSize, useCorkTexture, useKeyboardShortcuts
│   ├── layouts/                    # WorkspaceLayout
│   ├── services/                   # Tauri runtime & Explorer/storage service boundary
│   ├── stores/                     # Zustand workspace store + undo/redo history
│   ├── types/                      # Strict TypeScript domain contracts
│   └── utils/                      # Geometry, styles, date, ID helpers
└── src-tauri/                      # Rust backend & Tauri 2 desktop configuration
    ├── capabilities/               # Least-privilege window permissions
    ├── icons/                      # Native desktop icon bundle
    └── src/
        ├── storage/                # Data Directory path boundary validation
        ├── lib.rs                  # Plugin registration & Explorer command
        └── main.rs
```

---

## Storage Architecture & Roadmap

ThreadNote follows a **User-Defined Data Directory** design — all SQLite databases, boards, notes, images, and attachments live inside a single portable folder chosen by the user, completely separate from the application installation directory. See [docs/STORAGE_ARCHITECTURE.md](docs/STORAGE_ARCHITECTURE.md) for full details.

**Next Steps:**

- [ ] Connect local **SQLite** persistence (`tauri-plugin-sql`) inside `<DataDirectory>/database/`.
- [ ] Persist imported images and document attachments into `<DataDirectory>/assets/` through the Rust backend boundary.
- [ ] Add debounced board autosave and manual/scheduled backups inside `<DataDirectory>/backups/`.
