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
      if (editingCardId || editingThreadId || settingsOpen) return;

      const isMod = event.ctrlKey || event.metaKey;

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
        return;
      }

      if (isMod && (event.key === '=' || event.key === '+')) {
        event.preventDefault();
        zoomBy(1.15);
        return;
      }

      if (isMod && event.key === '-') {
        event.preventDefault();
        zoomBy(0.87);
        return;
      }

      if (isMod && event.key === '0') {
        event.preventDefault();
        requestFitToScreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
