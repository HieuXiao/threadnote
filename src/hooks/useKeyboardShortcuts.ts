import { useEffect } from 'react';

import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

interface ShortcutHandlers {
  onFocusSearch?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

export function useKeyboardShortcuts({ onFocusSearch }: ShortcutHandlers = {}) {
  const selectedCardIds = useWorkspaceStore((s) => s.selectedCardIds);
  const selectedThreadId = useWorkspaceStore((s) => s.selectedThreadId);
  const editingCardId = useWorkspaceStore((s) => s.editingCardId);
  const editingThreadId = useWorkspaceStore((s) => s.editingThreadId);
  const settingsOpen = useWorkspaceStore((s) => s.settingsOpen);

  const undo = useWorkspaceStore((s) => s.undo);
  const redo = useWorkspaceStore((s) => s.redo);
  const deleteCards = useWorkspaceStore((s) => s.deleteCards);
  const deleteThread = useWorkspaceStore((s) => s.deleteThread);
  const clearSelection = useWorkspaceStore((s) => s.clearSelection);
  const zoomBy = useWorkspaceStore((s) => s.zoomBy);
  const requestFitToScreen = useWorkspaceStore((s) => s.requestFitToScreen);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isMod = event.ctrlKey || event.metaKey;

      // Always block WebView2 native page-zoom hotkeys (Ctrl + +/-/0) so desktop chrome
      // never scales when zoomHotkeysEnabled is turned on for touchpad pinch support.
      const isZoomInKey =
        event.key === '=' ||
        event.key === '+' ||
        event.code === 'Equal' ||
        event.code === 'NumpadAdd';
      const isZoomOutKey =
        event.key === '-' || event.code === 'Minus' || event.code === 'NumpadSubtract';
      const isZoomResetKey =
        event.key === '0' || event.code === 'Digit0' || event.code === 'Numpad0';

      if (isMod && (isZoomInKey || isZoomOutKey || isZoomResetKey)) {
        event.preventDefault();
        if (editingCardId || editingThreadId || settingsOpen || isEditableTarget(event.target)) {
          return;
        }
        if (isZoomInKey) {
          zoomBy(1.15);
        } else if (isZoomOutKey) {
          zoomBy(0.87);
        } else {
          requestFitToScreen();
        }
        return;
      }

      if (editingCardId || editingThreadId || settingsOpen) return;

      if (isMod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onFocusSearch?.();
        return;
      }

      if (isEditableTarget(event.target)) return;

      if (isMod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      if (
        (isMod && event.key.toLowerCase() === 'y') ||
        (isMod && event.shiftKey && event.key.toLowerCase() === 'z')
      ) {
        event.preventDefault();
        redo();
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedCardIds.length > 0) {
          event.preventDefault();
          deleteCards(selectedCardIds);
        } else if (selectedThreadId) {
          event.preventDefault();
          deleteThread(selectedThreadId);
        }
        return;
      }

      if (event.key === 'Escape') {
        clearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [
    clearSelection,
    deleteCards,
    deleteThread,
    editingCardId,
    editingThreadId,
    onFocusSearch,
    redo,
    requestFitToScreen,
    selectedCardIds,
    selectedThreadId,
    settingsOpen,
    undo,
    zoomBy,
  ]);
}
