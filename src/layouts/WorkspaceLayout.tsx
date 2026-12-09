import { useCallback, useEffect, useRef } from 'react';

import { WorkspaceCanvas } from '@/components/canvas/WorkspaceCanvas';
import { BoardIcon, PlusIcon } from '@/components/common/Icons';
import { ToastStack } from '@/components/common/ToastStack';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { MainToolbar } from '@/components/toolbar/MainToolbar';
import { ThreadEditorModal } from '@/features/connections/ThreadEditorModal';
import { CardEditorModal } from '@/features/notes/CardEditorModal';
import { SettingsModal } from '@/features/settings/SettingsModal';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

export function WorkspaceLayout() {
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const boards = useWorkspaceStore((s) => s.boards);
  const theme = useWorkspaceStore((s) => s.theme);
  const createBoard = useWorkspaceStore((s) => s.createBoard);
  const purgeExpiredTrash = useWorkspaceStore((s) => s.purgeExpiredTrash);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    purgeExpiredTrash();
  }, [purgeExpiredTrash]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, []);

  useKeyboardShortcuts({ onFocusSearch: handleFocusSearch });

  const hasValidActiveBoard = boards.some((b) => b.id === activeBoardId && !b.isTrashed);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#f6f4ef] text-stone-900 dark:bg-[#161514] dark:text-stone-100">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {hasValidActiveBoard ? (
          <>
            <MainToolbar searchInputRef={searchInputRef} />
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <WorkspaceCanvas />
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center bg-[#f6f4ef] p-6 text-center dark:bg-[#161514]">
            <div className="rounded-2xl border border-stone-200 bg-[#fdfcf9] p-8 shadow-sm dark:border-stone-800 dark:bg-[#1d1b19]">
              <BoardIcon className="mx-auto h-9 w-9 text-stone-400 dark:text-stone-500" />
              <h2 className="mt-3 text-base font-semibold text-stone-900 dark:text-stone-100">
                Welcome to ThreadNote
              </h2>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                Create your first corkboard to start pinning docs, images, code snippets, and
                todolists.
              </p>
              <button
                type="button"
                onClick={() => createBoard()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Create New Board
              </button>
            </div>
          </div>
        )}
      </div>

      <CardEditorModal />
      <ThreadEditorModal />
      <SettingsModal />
      <ToastStack />
    </div>
  );
}
