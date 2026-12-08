import { type RefObject, useEffect, useRef, useState } from 'react';

import {
  CloseIcon,
  CodeIcon,
  DocumentIcon,
  ImageIcon,
  RedoIcon,
  SearchIcon,
  TodoIcon,
  UndoIcon,
} from '@/components/common/Icons';
import { SearchPopover } from '@/features/search/SearchPopover';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type CardType } from '@/types';

interface MainToolbarProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
}

export function MainToolbar({ searchInputRef }: MainToolbarProps) {
  const boards = useWorkspaceStore((s) => s.boards);
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const undoCount = useWorkspaceStore((s) => s.undoStack.length);
  const redoCount = useWorkspaceStore((s) => s.redoStack.length);

  const renameBoard = useWorkspaceStore((s) => s.renameBoard);
  const addCard = useWorkspaceStore((s) => s.addCard);
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);
  const undo = useWorkspaceStore((s) => s.undo);
  const redo = useWorkspaceStore((s) => s.redo);

  const activeBoard = boards.find((b) => b.id === activeBoardId);

  const [isRenaming, setIsRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!activeBoard) return null;

  const commitTitle = () => {
    if (titleDraft.trim()) {
      renameBoard(activeBoard.id, titleDraft);
    }
    setIsRenaming(false);
  };

  const handleQuickAdd = (type: CardType) => {
    addCard({ type });
  };

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-stone-200/90 bg-[#fdfcf9] px-3 select-none dark:border-stone-800 dark:bg-[#1d1b19]">
      {/* Left: Current Board Title */}
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: activeBoard.accentColor }}
        />
        {isRenaming ? (
          <input
            type="text"
            value={titleDraft}
            autoFocus
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitTitle();
              if (e.key === 'Escape') setIsRenaming(false);
            }}
            className="w-52 rounded-md border border-stone-300 bg-white px-2 py-1 text-sm font-semibold text-stone-900 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100"
            aria-label="Board title"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTitleDraft(activeBoard.title);
              setIsRenaming(true);
            }}
            className="max-w-[220px] truncate rounded-md px-1.5 py-1 text-sm font-semibold tracking-tight text-stone-900 transition-colors hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-800"
            title="Click to rename board"
          >
            {activeBoard.title}
          </button>
        )}
      </div>

      {/* Center: 4 Card Types (Doc, Image, Code, Todolist) + Undo/Redo */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1">
        <div className="flex items-center rounded-lg border border-stone-200/90 bg-[#f6f4ef] p-0.5 dark:border-stone-700/80 dark:bg-[#161514]">
          <ToolbarActionButton
            icon={<DocumentIcon className="h-3.5 w-3.5" />}
            label="Doc"
            title="Add Doc Card"
            onClick={() => handleQuickAdd('doc')}
          />
          <ToolbarActionButton
            icon={<ImageIcon className="h-3.5 w-3.5" />}
            label="Image"
            title="Add Image Card"
            onClick={() => handleQuickAdd('image')}
          />
          <ToolbarActionButton
            icon={<CodeIcon className="h-3.5 w-3.5" />}
            label="Code"
            title="Add Code Card"
            onClick={() => handleQuickAdd('code')}
          />
          <ToolbarActionButton
            icon={<TodoIcon className="h-3.5 w-3.5" />}
            label="Todolist"
            title="Add Todolist Card"
            onClick={() => handleQuickAdd('todolist')}
          />
        </div>

        <div className="mx-0.5 h-5 w-px bg-stone-200 dark:bg-stone-800" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={undoCount === 0}
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <UndoIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoCount === 0}
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <RedoIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Search */}
      <div className="flex items-center">
        <div ref={searchWrapperRef} className="relative">
          <div className="flex items-center rounded-lg border border-stone-200 bg-[#f6f4ef] px-2.5 py-1 focus-within:border-stone-400 focus-within:bg-white dark:border-stone-700 dark:bg-[#161514] dark:focus-within:border-stone-500 dark:focus-within:bg-[#24211e]">
            <SearchIcon className="h-3.5 w-3.5 shrink-0 text-stone-400 dark:text-stone-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search board... (Ctrl+K)"
              className="w-40 bg-transparent px-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none lg:w-52 dark:text-stone-100 dark:placeholder:text-stone-500"
              aria-label="Search notes on board"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="rounded p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                aria-label="Clear search"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            )}
          </div>
          <SearchPopover open={searchFocused} onClose={() => setSearchFocused(false)} />
        </div>
      </div>
    </header>
  );
}

function ToolbarActionButton({
  icon,
  label,
  title,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-white hover:text-stone-950 hover:shadow-2xs dark:text-stone-300 dark:hover:bg-[#262320] dark:hover:text-stone-100"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
