# Development Environment Setup (Windows 10/11)

This guide walks through setting up a local development environment for **ThreadNote** on Windows 10 or Windows 11.

## 1. Prerequisites

Install the following tools before cloning or building ThreadNote:

### Microsoft C++ Build Tools

Tauri compiles the Rust desktop backend using the MSVC toolchain.

1. Download and run the [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) installer.
2. Select the **Desktop development with C++** workload.
3. Ensure the **MSVC v143+ C++ x64/x86 build tools** and **Windows 10/11 SDK** components are checked.

### Microsoft Edge WebView2

Tauri 2 renders the React frontend using the system WebView2 runtime.

- Windows 11 includes WebView2 pre-installed.
- On Windows 10, verify or install the [Microsoft Edge WebView2 Evergreen Standalone Installer](https://developer.microsoft.com/en-us/microsoft-edge/webview2/).

### Rust Toolchain

1. Install Rust via [rustup](https://rustup.rs/).
2. Verify the MSVC target is active:

```powershell
rustc -V
cargo -V
rustup show active-toolchain
```

Expected toolchain target: `stable-x86_64-pc-windows-msvc`.

### Node.js & npm

Install Node.js (LTS or current) with npm:

```powershell
node -v
npm -v
```

## 2. Project Installation

Clone the repository and install JavaScript dependencies:

```powershell
git clone https://github.com/HieuXiao/threadnote.git
cd threadnote
npm install
```

Optional environment configuration:

```powershell
Copy-Item .env.example .env
```

Environment variables exposed to Vite must use the `VITE_` prefix (see `src/vite-env.d.ts` and `src/lib/env.ts`). Never commit `.env` or local secrets.

## 3. Running in Development

### Desktop Application (Recommended)

Starts the Vite dev server on `http://localhost:1420` and launches the native Tauri 2 desktop window:

```powershell
npm run tauri:dev
```

> The first Rust build compiles Tauri 2 and SQLite dependencies and may take a few minutes. Subsequent incremental builds are fast.

### Frontend Only (Browser Preview)

Runs only the Vite dev server without launching the Tauri desktop shell:

```powershell
npm run dev
```

## 4. Verification & Code Quality Commands

Run these checks before committing changes:

```powershell
# TypeScript strict type-checking
npm run typecheck

# ESLint code quality checks
npm run lint

# Prettier formatting verification
npm run format:check

# Frontend production build
npm run build

# Rust backend compilation check & unit tests
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

To auto-fix lint or formatting issues:

```powershell
npm run lint:fix
npm run format
```

## 5. Production Build

Build the optimized frontend and native Windows desktop installers/bundles:

```powershell
npm run tauri:build
```

Build outputs are placed inside `src-tauri/target/release/bundle/`.

## 6. Code Conventions

- **TypeScript Strict Mode**: Enabled across `tsconfig.app.json` and `tsconfig.node.json` (including `noUncheckedIndexedAccess` and `verbatimModuleSyntax`).
- **Import Conventions**:
  - Use the `@/` alias for imports from `src/` (e.g., `import { env } from '@/lib/env';`).
  - Avoid deep relative imports (`../../...`); ESLint enforces this rule.
  - Use inline type imports (`import { type Foo } from '@/types/...'`).
- **Formatting**: Managed by Prettier (`.prettierrc`) and integrated with ESLint via `eslint-config-prettier`.

## 7. Windows Troubleshooting

### Missing `@tauri-apps/cli-win32-x64-msvc` native binding

If `npm run tauri:dev` fails with `Cannot find module '@tauri-apps/cli-win32-x64-msvc'`, npm skipped the optional platform binary during installation. Re-run:

```powershell
npm install --include=optional
```

### Linker error (`link.exe` not found)

Ensure the **Desktop development with C++** workload is installed in Visual Studio Build Tools and restart your terminal so PATH updates take effect.

### Port `1420` already in use

`vite.config.ts` enforces `strictPort: true` on port `1420` so Tauri always connects to the expected dev server. Stop any other process bound to port `1420` before launching `npm run tauri:dev`.
