import { invoke } from '@tauri-apps/api/core';

import { isTauriRuntime } from '@/services/runtime';
import {
  type Board,
  type CanvasPreferences,
  type NoteCard,
  type ThreadConnection,
  type ViewportState,
} from '@/types';

export interface PersistedWorkspaceSnapshot {
  boards: Board[];
  cards: NoteCard[];
  threads: ThreadConnection[];
  viewports: Record<string, ViewportState>;
  activeBoardId: string;
  canvasPreferences?: CanvasPreferences;
}

const FALLBACK_STORAGE_PREFIX = 'threadnote.workspace.v1:';

function emptySnapshot(): PersistedWorkspaceSnapshot {
  return {
    boards: [],
    cards: [],
    threads: [],
    viewports: {},
    activeBoardId: '',
  };
}

/**
 * Loads the complete ThreadNote workspace (per-board folders, notes, assets, and manifest)
 * from the user-selected Data Directory via the Rust backend boundary.
 */
export async function loadWorkspaceFromDirectory(
  dataDirectory: string,
): Promise<PersistedWorkspaceSnapshot> {
  const trimmed = dataDirectory.trim();
  if (!trimmed) {
    return emptySnapshot();
  }

  if (isTauriRuntime()) {
    return invoke<PersistedWorkspaceSnapshot>('load_workspace', {
      dataDirectory: trimmed,
    });
  }

  // Fallback for non-Tauri browser preview
  try {
    const raw = window.localStorage.getItem(`${FALLBACK_STORAGE_PREFIX}${trimmed}`);
    if (!raw) return emptySnapshot();
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceSnapshot>;
    return {
      boards: Array.isArray(parsed.boards) ? parsed.boards : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      threads: Array.isArray(parsed.threads) ? parsed.threads : [],
      viewports: parsed.viewports ?? {},
      activeBoardId: typeof parsed.activeBoardId === 'string' ? parsed.activeBoardId : '',
      canvasPreferences: parsed.canvasPreferences,
    };
  } catch {
    return emptySnapshot();
  }
}

/**
 * Saves the workspace snapshot to the user-selected Data Directory.
 * Each board is stored in its own folder with human-readable README.md, notes/*.md,
 * real image files in assets/, and structured board.json.
 */
export async function saveWorkspaceToDirectory(
  dataDirectory: string,
  snapshot: PersistedWorkspaceSnapshot,
): Promise<void> {
  const trimmed = dataDirectory.trim();
  if (!trimmed) {
    return;
  }

  if (isTauriRuntime()) {
    await invoke('save_workspace', {
      dataDirectory: trimmed,
      snapshot,
    });
    return;
  }

  try {
    window.localStorage.setItem(`${FALLBACK_STORAGE_PREFIX}${trimmed}`, JSON.stringify(snapshot));
  } catch {
    // Ignore browser preview storage quota limits
  }
}
