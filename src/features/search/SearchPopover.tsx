import { useMemo } from 'react';

import { CloseIcon, SearchIcon, ThreadConnectIcon } from '@/components/common/Icons';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { CARD_COLORS, CARD_TYPE_META, getCardDisplayTitle } from '@/utils/cardStyles';

interface SearchPopoverProps {
  open: boolean;
  onClose: () => void;
}

export function SearchPopover({ open, onClose }: SearchPopoverProps) {
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const cards = useWorkspaceStore((s) => s.cards);
  const threads = useWorkspaceStore((s) => s.threads);
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const focusCard = useWorkspaceStore((s) => s.focusCard);
  const selectThread = useWorkspaceStore((s) => s.selectThread);

  const normalized = searchQuery.trim().toLowerCase();

  const matchedCards = useMemo(() => {
    const boardCards = cards.filter((c) => c.boardId === activeBoardId);
    if (!normalized) return boardCards.slice(0, 7);
    return boardCards.filter(
      (c) =>
        c.title.toLowerCase().includes(normalized) ||
        c.content.toLowerCase().includes(normalized) ||
        CARD_TYPE_META[c.type].label.toLowerCase().includes(normalized),
    );
  }, [activeBoardId, cards, normalized]);

  const matchedThreads = useMemo(() => {
    if (!normalized) return [];
    return threads.filter(
      (t) =>
        t.boardId === activeBoardId &&
        (t.label.toLowerCase().includes(normalized) ||
          t.description.toLowerCase().includes(normalized)),
    );
  }, [activeBoardId, normalized, threads]);

  if (!open) return null;

  return (
    <div className="absolute top-full left-0 z-40 mt-1.5 w-80 overflow-hidden rounded-xl border border-stone-200 bg-[#fdfcf9] shadow-xl dark:border-stone-700 dark:bg-[#211e1c]">
      <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2 text-[11px] font-medium text-stone-500 dark:border-stone-800 dark:text-stone-400">
        <span className="flex items-center gap-1.5">
          <SearchIcon className="h-3.5 w-3.5" />
          {normalized ? `Matches for "${searchQuery}"` : 'Jump to Card on Board'}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          aria-label="Close search results"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto p-1.5">
        {matchedCards.length === 0 && matchedThreads.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-stone-400 dark:text-stone-500">
            No matching cards or threads on this board.
          </div>
        ) : (
          <>
            {matchedCards.length > 0 && (
              <div className="space-y-0.5">
                {matchedCards.map((card) => {
                  const palette = CARD_COLORS[card.color];
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        focusCard(card.id);
                        onClose();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-stone-300 dark:border-stone-600"
                        style={{ backgroundColor: palette.pinHead }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-medium text-stone-900 dark:text-stone-100">
                            {getCardDisplayTitle(card)}
                          </span>
                          <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                            {CARD_TYPE_META[card.type].shortLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-stone-500 dark:text-stone-400">
                          {card.content}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {matchedThreads.length > 0 && (
              <div className="mt-2 border-t border-stone-100 pt-1.5 dark:border-stone-800">
                <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-400 uppercase dark:text-stone-500">
                  Threads
                </div>
                {matchedThreads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      selectThread(thread.id);
                      onClose();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
                  >
                    <ThreadConnectIcon className="h-3.5 w-3.5 shrink-0 text-red-700 dark:text-red-400" />
                    <span className="truncate font-medium">
                      {thread.label || 'Untitled Thread'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
