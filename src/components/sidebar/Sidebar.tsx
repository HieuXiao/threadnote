import { useEffect, useMemo, useRef, useState } from 'react';

import {
  BrandLogoIcon,
  CopyIcon,
  EditIcon,
  GripVerticalIcon,
  MoonIcon,
  PlusIcon,
  SettingsIcon,
  SidebarCollapseIcon,
  SunIcon,
  TrashIcon,
} from '@/components/common/Icons';
import { isTauriRuntime } from '@/services/runtime';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

export function Sidebar() {
  const boards = useWorkspaceStore((s) => s.boards);
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const settingsOpen = useWorkspaceStore((s) => s.settingsOpen);
  const theme = useWorkspaceStore((s) => s.theme);

  const openBoard = useWorkspaceStore((s) => s.openBoard);
  const createBoard = useWorkspaceStore((s) => s.createBoard);
  const renameBoard = useWorkspaceStore((s) => s.renameBoard);
  const reorderBoards = useWorkspaceStore((s) => s.reorderBoards);
  const duplicateBoard = useWorkspaceStore((s) => s.duplicateBoard);
  const moveBoardToTrash = useWorkspaceStore((s) => s.moveBoardToTrash);
  const toggleSidebar = useWorkspaceStore((s) => s.toggleSidebar);
  const setSettingsOpen = useWorkspaceStore((s) => s.setSettingsOpen);
  const toggleTheme = useWorkspaceStore((s) => s.toggleTheme);

  const [draggingBoardId, setDraggingBoardId] = useState<string | null>(null);
  const [renamingBoardId, setRenamingBoardId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const justDraggedRef = useRef(false);

  useEffect(() => {
    if (!draggingBoardId) return;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = 'grabbing';
    return () => {
      document.body.style.cursor = prevCursor;
    };
  }, [draggingBoardId]);

  const activeBoards = useMemo(() => boards.filter((b) => !b.isTrashed), [boards]);
  const trashedCount = useMemo(() => boards.filter((b) => b.isTrashed).length, [boards]);

  const runtimeLabel = isTauriRuntime() ? 'Tauri Desktop' : 'Dev Server';

  const commitRename = (boardId: string) => {
    if (renameDraft.trim()) {
      renameBoard(boardId, renameDraft);
    }
    setRenamingBoardId(null);
  };

  /**
   * Pointer-event based live drag reordering — works reliably inside Tauri 2 WebView2
   * (where native HTML5 dragstart/drop is intercepted by the desktop window file-drop handler).
   */
  const startBoardPointerDrag = (
    event: React.PointerEvent,
    boardId: string,
    immediate = false,
  ) => {
    if (event.button !== 0 || renamingBoardId === boardId) return;

    const startY = event.clientY;
    let isDragging = immediate;

    if (immediate) {
      event.preventDefault();
      setDraggingBoardId(boardId);
    }

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!isDragging) {
        if (Math.abs(moveEvent.clientY - startY) < 5) return;
        isDragging = true;
        setDraggingBoardId(boardId);
      }

      justDraggedRef.current = true;

      // Find which board row the pointer is vertically overlapping and live-swap
      for (const [candidateId, el] of rowRefs.current.entries()) {
        if (candidateId === boardId) continue;
        const rect = el.getBoundingClientRect();
        if (moveEvent.clientY >= rect.top && moveEvent.clientY <= rect.bottom) {
          reorderBoards(boardId, candidateId);
          break;
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      setDraggingBoardId(null);
      if (justDraggedRef.current) {
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-stone-200/90 bg-[#f6f4ef] transition-[width] duration-200 select-none dark:border-stone-800 dark:bg-[#161514] ${
        sidebarCollapsed ? 'w-[60px]' : 'w-[248px]'
      }`}
      aria-label="Boards Sidebar"
    >
      {/* App Brand & Collapse Toggle */}
      <div className="flex h-13 items-center justify-between border-b border-stone-200/80 px-3 dark:border-stone-800">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogoIcon className="h-7 w-7 shrink-0" />
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                ThreadNote
              </div>
              <div className="truncate text-[10px] font-medium tracking-wider text-stone-500 uppercase dark:text-stone-400">
                Visual Corkboard
              </div>
            </div>
          )}
        </div>

        {!sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-md p-1.5 text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <SidebarCollapseIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {sidebarCollapsed && (
        <div className="flex justify-center border-b border-stone-200/70 py-2 dark:border-stone-800">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-md p-1.5 text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <SidebarCollapseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* New Board Action */}
      <div className="p-2.5">
        <button
          type="button"
          onClick={() => createBoard()}
          className={`flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300/90 bg-[#fdfcf9] text-xs font-medium text-stone-800 shadow-xs transition-colors hover:border-stone-400 hover:bg-white dark:border-stone-700 dark:bg-[#211e1c] dark:text-stone-100 dark:hover:border-stone-600 dark:hover:bg-[#2a2623] ${
            sidebarCollapsed ? 'h-9 px-0' : 'h-9 px-3'
          }`}
          title="Create a new board"
        >
          <PlusIcon className="h-3.5 w-3.5 text-red-700 dark:text-red-400" />
          {!sidebarCollapsed && <span>New Board</span>}
        </button>
      </div>

      {/* User-Reorderable Boards List */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-2">
        {!sidebarCollapsed && (
          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[10px] font-semibold tracking-wider text-stone-400 uppercase dark:text-stone-500">
              Boards ({activeBoards.length})
            </span>
            <span className="text-[10px] text-stone-400 dark:text-stone-500">Drag to reorder</span>
          </div>
        )}

        <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {activeBoards.length === 0 ? (
            !sidebarCollapsed && (
              <p className="px-2.5 py-4 text-center text-xs text-stone-400 dark:text-stone-500">
                No boards yet. Click &ldquo;New Board&rdquo; to begin.
              </p>
            )
          ) : (
            activeBoards.map((board) => {
              const isSelected = activeBoardId === board.id;
              const isDragging = draggingBoardId === board.id;
              const isRenaming = renamingBoardId === board.id;

              if (sidebarCollapsed) {
                return (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => openBoard(board.id)}
                    title={board.title}
                    className={`flex h-9 w-full items-center justify-center rounded-lg transition-colors ${
                      isSelected
                        ? 'bg-white shadow-xs ring-1 ring-stone-200/90 dark:bg-[#24211e] dark:ring-stone-700'
                        : 'hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: board.accentColor }}
                    />
                  </button>
                );
              }

              return (
                <div
                  key={board.id}
                  ref={(node) => {
                    if (node) {
                      rowRefs.current.set(board.id, node);
                    } else {
                      rowRefs.current.delete(board.id);
                    }
                  }}
                  onPointerDown={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest('input') || target.closest('[data-board-action="true"]')) {
                      return;
                    }
                    startBoardPointerDrag(e, board.id, false);
                  }}
                  className={`group relative flex touch-none items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs transition-all ${
                    isDragging
                      ? 'z-10 scale-[1.02] bg-white font-medium text-stone-950 shadow-md ring-2 ring-red-600/70 dark:bg-[#2a2623] dark:text-stone-100 dark:ring-red-500/80'
                      : isSelected
                        ? 'bg-white font-medium text-stone-950 shadow-xs ring-1 ring-stone-200/90 dark:bg-[#24211e] dark:text-stone-100 dark:ring-stone-700'
                        : 'text-stone-600 hover:bg-stone-200/55 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-100'
                  }`}
                >
                  <span
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startBoardPointerDrag(e, board.id, true);
                    }}
                    className="cursor-grab text-stone-300 transition-colors group-hover:text-stone-500 active:cursor-grabbing dark:text-stone-600 dark:group-hover:text-stone-400"
                    title="Drag to reorder board"
                  >
                    <GripVerticalIcon className="h-3.5 w-3.5" />
                  </span>

                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: board.accentColor }}
                  />

                  {isRenaming ? (
                    <input
                      type="text"
                      value={renameDraft}
                      autoFocus
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => commitRename(board.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(board.id);
                        if (e.key === 'Escape') setRenamingBoardId(null);
                      }}
                      className="min-w-0 flex-1 rounded border border-stone-300 bg-white px-1.5 py-0.5 text-xs font-medium text-stone-900 focus:border-red-700 focus:outline-none dark:border-stone-600 dark:bg-[#161514] dark:text-stone-100"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (justDraggedRef.current) return;
                        openBoard(board.id);
                      }}
                      className="min-w-0 flex-1 truncate text-left"
                    >
                      {board.title}
                    </button>
                  )}

                  {!isRenaming && (
                    <div
                      data-board-action="true"
                      className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenameDraft(board.title);
                          setRenamingBoardId(board.id);
                        }}
                        className="rounded p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-800 dark:hover:bg-stone-700 dark:hover:text-stone-100"
                        title="Rename board"
                        aria-label={`Rename ${board.title}`}
                      >
                        <EditIcon className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateBoard(board.id);
                        }}
                        className="rounded p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-800 dark:hover:bg-stone-700 dark:hover:text-stone-100"
                        title="Duplicate board"
                        aria-label={`Duplicate ${board.title}`}
                      >
                        <CopyIcon className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBoardToTrash(board.id);
                        }}
                        className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        title="Move board to Trash"
                        aria-label={`Move ${board.title} to Trash`}
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer: Settings Modal + Theme Toggle + Runtime */}
      <div className="space-y-1 border-t border-stone-200/80 p-2 dark:border-stone-800">
        <div className={`flex items-center gap-1 ${sidebarCollapsed ? 'flex-col' : ''}`}>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title={sidebarCollapsed ? 'Settings & Trash' : 'Open Settings'}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
              settingsOpen
                ? 'bg-stone-200/85 text-stone-950 dark:bg-stone-800 dark:text-stone-100'
                : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-100'
            } ${sidebarCollapsed ? 'w-full justify-center px-0' : 'flex-1'}`}
          >
            <SettingsIcon
              className={`h-4 w-4 shrink-0 ${
                settingsOpen
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            />
            {!sidebarCollapsed && (
              <>
                <span className="flex-1 text-left">Settings</span>
                {trashedCount > 0 && (
                  <span
                    className="rounded-full bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                    title={`${trashedCount} item(s) in Trash`}
                  >
                    {trashedCount}
                  </span>
                )}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`flex items-center justify-center rounded-lg p-2 text-stone-600 transition-colors hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-amber-300 ${
              sidebarCollapsed ? 'w-full' : ''
            }`}
          >
            {theme === 'dark' ? (
              <SunIcon className="h-4 w-4 text-amber-400" />
            ) : (
              <MoonIcon className="h-4 w-4" />
            )}
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="mt-1 rounded-lg border border-stone-200/80 bg-[#fdfcf9] px-2.5 py-2 dark:border-stone-800 dark:bg-[#1d1b19]">
            <div className="flex items-center justify-between text-[10px] font-medium text-stone-600 dark:text-stone-300">
              <span>Local Session</span>
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                In-Memory
              </span>
            </div>
            <p className="mt-0.5 truncate text-[10px] text-stone-400 dark:text-stone-500">
              {runtimeLabel}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
