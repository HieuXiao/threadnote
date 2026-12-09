import { useEffect } from 'react';

import {
  loadWorkspaceFromDirectory,
  type PersistedWorkspaceSnapshot,
  saveWorkspaceToDirectory,
} from '@/services/workspacePersistenceService';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

const AUTOSAVE_DEBOUNCE_MS = 280;

let pendingTimer: number | null = null;
let inFlightSave: Promise<void> = Promise.resolve();
let hasPendingChanges = false;
let pendingDirectory = '';

function extractSnapshot(): PersistedWorkspaceSnapshot {
  const state = useWorkspaceStore.getState();
  return {
    boards: state.boards,
    cards: state.cards,
    threads: state.threads,
    viewports: state.viewports,
    activeBoardId: state.activeBoardId,
    canvasPreferences: state.canvasPreferences,
  };
}

function enqueueDiskWrite(targetDir: string): Promise<void> {
  const trimmed = targetDir.trim();
  if (!trimmed) return Promise.resolve();

  const snapshot = extractSnapshot();
  hasPendingChanges = false;

  inFlightSave = inFlightSave
    .catch(() => {
      // Recover promise chain after any prior write error
    })
    .then(async () => {
      const currentState = useWorkspaceStore.getState();
      // Abort stale write if user switched to another directory while queued
      if (currentState.storageSettings.dataDirectory.trim() !== trimmed) {
        return;
      }

      currentState.setSaveStatus('saving', null);
      try {
        await saveWorkspaceToDirectory(trimmed, snapshot);
        if (useWorkspaceStore.getState().storageSettings.dataDirectory.trim() === trimmed) {
          useWorkspaceStore.getState().setSaveStatus('saved', null);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (useWorkspaceStore.getState().storageSettings.dataDirectory.trim() === trimmed) {
          useWorkspaceStore.getState().setSaveStatus('error', message);
        }
      }
    });

  return inFlightSave;
}

function scheduleAutosave(dataDirectory: string): void {
  const trimmed = dataDirectory.trim();
  if (!trimmed) return;

  hasPendingChanges = true;
  pendingDirectory = trimmed;

  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
  }

  pendingTimer = window.setTimeout(() => {
    pendingTimer = null;
    void enqueueDiskWrite(trimmed);
  }, AUTOSAVE_DEBOUNCE_MS);
}

/**
 * Immediately flushes any pending debounced autosave to disk.
 * Called before switching Data Directories or closing the application.
 */
export async function flushPendingWorkspaceSave(): Promise<void> {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }

  if (hasPendingChanges && pendingDirectory) {
    await enqueueDiskWrite(pendingDirectory);
  } else {
    await inFlightSave;
  }
}

/**
 * Synchronizes the Zustand workspace with the user's selected Data Directory:
 * - Loads per-board folders whenever `dataDirectory` is set or changed.
 * - Debounces & serializes saves whenever boards, cards, threads, viewports, or preferences change.
 */
export function useWorkspacePersistence(): void {
  const dataDirectory = useWorkspaceStore((s) => s.storageSettings.dataDirectory);

  // 1. Load & hydrate whenever Data Directory changes
  useEffect(() => {
    const trimmed = dataDirectory.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    hasPendingChanges = false;
    pendingDirectory = '';

    useWorkspaceStore.getState().setWorkspaceLoading();

    void (async () => {
      try {
        await inFlightSave.catch(() => undefined);
        const snapshot = await loadWorkspaceFromDirectory(trimmed);
        if (cancelled) return;

        const hadExpiredTrash = useWorkspaceStore.getState().hydrateWorkspace(snapshot);
        if (hadExpiredTrash) {
          scheduleAutosave(trimmed);
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        useWorkspaceStore.getState().setSaveStatus('error', message);
        useWorkspaceStore.getState().pushToast(`Could not load Data Directory: ${message}`, 'warning');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dataDirectory]);

  // 2. Subscribe to persisted workspace state mutations for debounced autosave
  useEffect(() => {
    const unsubscribe = useWorkspaceStore.subscribe((state, prevState) => {
      const dir = state.storageSettings.dataDirectory.trim();
      if (!dir || !state.isWorkspaceLoaded || !prevState.isWorkspaceLoaded) {
        return;
      }
      if (state.storageSettings.dataDirectory !== prevState.storageSettings.dataDirectory) {
        return;
      }

      const persistedChanged =
        state.boards !== prevState.boards ||
        state.cards !== prevState.cards ||
        state.threads !== prevState.threads ||
        state.viewports !== prevState.viewports ||
        state.activeBoardId !== prevState.activeBoardId ||
        state.canvasPreferences !== prevState.canvasPreferences;

      if (persistedChanged) {
        scheduleAutosave(dir);
      }
    });

    const handleBeforeUnload = () => {
      if (pendingTimer !== null) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (hasPendingChanges && pendingDirectory) {
        void enqueueDiskWrite(pendingDirectory);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, []);
}
