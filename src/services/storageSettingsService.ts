import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

import { isTauriRuntime } from '@/services/runtime';
import { DATA_DIRECTORY_LAYOUT, type StorageCategory, type StorageSettingsState } from '@/types';

/**
 * Storage Settings Service Boundary.
 *
 * - In Tauri Desktop runtime: uses the real native OS folder picker (`@tauri-apps/plugin-dialog`)
 *   and opens the selected directory in Windows Explorer via the Rust `open_directory_in_explorer` command.
 * - SQLite database writes and workspace file persistence are NOT yet enabled in this UI phase;
 *   only the directory pointer preference is stored locally in UI memory / localStorage.
 */

const DATA_DIR_STORAGE_KEY = 'threadnote.dataDirectory';

/** Default Windows drive root shown when first choosing a storage location. */
export const DEFAULT_DATA_ROOT = 'C:\\';
/** Suggested initial Data Directory path on drive C:\ for first-time setup. */
export const DEFAULT_DATA_DIRECTORY = 'C:\\ThreadNoteData';

export interface DirectoryActionResult {
  ok: boolean;
  cancelled?: boolean;
  message: string;
  selectedPath?: string;
}

function isAbsoluteFilePath(value: string): boolean {
  // Matches Windows drive paths (e.g. C:\ or C:\Folder), UNC paths (\\server\share), or POSIX (/...)
  return /^[a-zA-Z]:[\\/]/.test(value) || value.startsWith('\\\\') || value.startsWith('/');
}

function readSavedDataDirectory(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(DATA_DIR_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveDataDirectoryPointer(path: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (path) {
      window.localStorage.setItem(DATA_DIR_STORAGE_KEY, path);
    } else {
      window.localStorage.removeItem(DATA_DIR_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getInitialStorageSettings(): StorageSettingsState {
  return {
    dataDirectory: readSavedDataDirectory(),
    isPersistenceConnected: false,
  };
}

export function getPlannedDirectorySubfolders(): Array<{
  category: StorageCategory;
  relativePath: string;
  purpose: string;
}> {
  return [
    {
      category: 'database',
      relativePath: DATA_DIRECTORY_LAYOUT.database,
      purpose: 'SQLite index, graph edges, and workspace metadata (planned)',
    },
    {
      category: 'boards',
      relativePath: DATA_DIRECTORY_LAYOUT.boards,
      purpose: 'Board-level metadata and canvas viewport snapshots (planned)',
    },
    {
      category: 'notes',
      relativePath: DATA_DIRECTORY_LAYOUT.notes,
      purpose: 'Structured note payloads and long-form content (planned)',
    },
    {
      category: 'images',
      relativePath: DATA_DIRECTORY_LAYOUT.images,
      purpose: 'Imported scans, screenshots, and visual media (planned)',
    },
    {
      category: 'documents',
      relativePath: DATA_DIRECTORY_LAYOUT.documents,
      purpose: 'Attached PDFs, CSV datasets, and research files (planned)',
    },
    {
      category: 'attachments',
      relativePath: DATA_DIRECTORY_LAYOUT.attachments,
      purpose: 'General binary attachments linked to cards (planned)',
    },
    {
      category: 'backups',
      relativePath: DATA_DIRECTORY_LAYOUT.backups,
      purpose: 'Local point-in-time snapshots and manual backups (planned)',
    },
    {
      category: 'config',
      relativePath: DATA_DIRECTORY_LAYOUT.config,
      purpose: 'Portable workspace settings and preferences (planned)',
    },
  ];
}

/**
 * Opens the native OS File Explorer folder picker via Tauri 2 Dialog Plugin.
 * Defaults to drive C:\ when no starting directory is provided.
 */
export async function pickDataDirectoryViaExplorer(
  currentPath?: string,
  options: { persist?: boolean } = {},
): Promise<DirectoryActionResult> {
  const { persist = true } = options;

  if (!isTauriRuntime()) {
    return {
      ok: false,
      message:
        'Native Explorer folder picker requires the Tauri Desktop App. Launch with "npm run tauri:dev".',
    };
  }

  const startPath =
    currentPath && currentPath.trim().length > 0 ? currentPath.trim() : DEFAULT_DATA_ROOT;

  try {
    const selected = await open({
      directory: true,
      multiple: false,
      title: 'Select ThreadNote Data Directory',
      defaultPath: startPath,
    });

    if (selected === null) {
      return {
        ok: false,
        cancelled: true,
        message: 'Folder selection cancelled.',
      };
    }

    const folderPath = Array.isArray(selected) ? (selected[0] ?? '') : selected;
    if (!folderPath) {
      return {
        ok: false,
        cancelled: true,
        message: 'No folder selected.',
      };
    }

    if (persist) {
      saveDataDirectoryPointer(folderPath);
    }
    return {
      ok: true,
      selectedPath: folderPath,
      message: `Selected Data Directory: ${folderPath}`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: `Could not open Explorer folder dialog: ${detail}`,
    };
  }
}

/**
 * Validates and prepares (creates if needed in Tauri Desktop) the user-confirmed Data Directory,
 * then persists the selected directory pointer so ThreadNote unlocks the workspace.
 */
export async function confirmAndPrepareDataDirectory(
  targetPath: string,
): Promise<DirectoryActionResult> {
  const trimmed = targetPath.trim();
  if (!trimmed) {
    return {
      ok: false,
      message: 'Please choose a Data Directory before continuing.',
    };
  }

  if (!isAbsoluteFilePath(trimmed)) {
    return {
      ok: false,
      message: `Please enter or select a full folder path (for example, ${DEFAULT_DATA_DIRECTORY}).`,
    };
  }

  if (isTauriRuntime()) {
    try {
      const resolvedPath = await invoke<string>('ensure_data_directory', { path: trimmed });
      saveDataDirectoryPointer(resolvedPath);
      return {
        ok: true,
        selectedPath: resolvedPath,
        message: `Data Directory ready at "${resolvedPath}".`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        message: detail,
      };
    }
  }

  saveDataDirectoryPointer(trimmed);
  return {
    ok: true,
    selectedPath: trimmed,
    message: `Data Directory set to "${trimmed}".`,
  };
}

/**
 * Opens the user-selected Data Directory directly in Windows Explorer / OS file manager.
 */
export async function openDataDirectoryInExplorer(
  currentPath: string,
): Promise<DirectoryActionResult> {
  const trimmed = currentPath.trim();
  if (!trimmed) {
    return {
      ok: false,
      message: 'Please select a Data Directory first using Change Directory.',
    };
  }

  if (!isTauriRuntime()) {
    return {
      ok: false,
      message:
        'Opening folders in Explorer requires the Tauri Desktop App. Launch with "npm run tauri:dev".',
    };
  }

  try {
    await invoke('open_directory_in_explorer', { path: trimmed });
    return {
      ok: true,
      message: `Opened "${trimmed}" in Explorer.`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: `Failed to open directory: ${detail}`,
    };
  }
}
