import { useMemo, useState } from 'react';

import { CloseIcon, CopyIcon, PlusIcon, TrashIcon } from '@/components/common/Icons';
import { Modal } from '@/components/common/Modal';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type CardType, type NoteCard, type ThreadConnection } from '@/types';
import {
  CARD_COLOR_LIST,
  CARD_TYPE_META,
  getCardDisplayTitle,
  THREAD_COLORS,
} from '@/utils/cardStyles';

const CARD_TYPES: CardType[] = ['doc', 'image', 'code', 'todolist'];

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100 dark:placeholder:text-stone-500';

export function CardEditorModal() {
  const editingCardId = useWorkspaceStore((s) => s.editingCardId);
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const cards = useWorkspaceStore((s) => s.cards);
  const threads = useWorkspaceStore((s) => s.threads);
  const setEditingCardId = useWorkspaceStore((s) => s.setEditingCardId);
  const duplicateCard = useWorkspaceStore((s) => s.duplicateCard);
  const deleteCards = useWorkspaceStore((s) => s.deleteCards);

  const card = editingCardId ? (cards.find((c) => c.id === editingCardId) ?? null) : null;
  const boardCards = useMemo(
    () => cards.filter((c) => c.boardId === activeBoardId),
    [activeBoardId, cards],
  );
  const boardThreads = useMemo(
    () => threads.filter((t) => t.boardId === activeBoardId),
    [activeBoardId, threads],
  );

  const handleClose = () => setEditingCardId(null);

  return (
    <Modal
      open={Boolean(card)}
      title={card ? CARD_TYPE_META[card.type].label : 'Note Details'}
      subtitle="Edit note title, content, appearance, and connected threads."
      onClose={handleClose}
      maxWidthClass="max-w-xl"
      footer={
        card ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => duplicateCard(card.id)}
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <CopyIcon className="h-3.5 w-3.5" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCards([card.id]);
                  handleClose();
                }}
                className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-stone-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
            >
              Done
            </button>
          </div>
        ) : undefined
      }
    >
      {card && (
        <CardEditorBody
          key={card.id}
          card={card}
          boardCards={boardCards}
          boardThreads={boardThreads}
        />
      )}
    </Modal>
  );
}

function CardEditorBody({
  card,
  boardCards,
  boardThreads,
}: {
  card: NoteCard;
  boardCards: NoteCard[];
  boardThreads: ThreadConnection[];
}) {
  const updateCard = useWorkspaceStore((s) => s.updateCard);
  const setCardsColor = useWorkspaceStore((s) => s.setCardsColor);
  const toggleTodoItem = useWorkspaceStore((s) => s.toggleTodoItem);
  const addTodoItem = useWorkspaceStore((s) => s.addTodoItem);
  const removeTodoItem = useWorkspaceStore((s) => s.removeTodoItem);
  const addThread = useWorkspaceStore((s) => s.addThread);
  const setEditingThreadId = useWorkspaceStore((s) => s.setEditingThreadId);
  const setEditingCardId = useWorkspaceStore((s) => s.setEditingCardId);

  const [todoDraft, setTodoDraft] = useState('');
  const [connectTargetId, setConnectTargetId] = useState('');

  const connectedEntries = useMemo(() => {
    return boardThreads
      .filter((t) => t.sourceCardId === card.id || t.targetCardId === card.id)
      .map((thread) => {
        const otherId =
          thread.sourceCardId === card.id ? thread.targetCardId : thread.sourceCardId;
        const otherCard = boardCards.find((c) => c.id === otherId);
        return { thread, otherCard };
      })
      .filter((entry): entry is { thread: ThreadConnection; otherCard: NoteCard } =>
        Boolean(entry.otherCard),
      );
  }, [boardCards, boardThreads, card.id]);

  const connectableCards = useMemo(() => {
    const connectedIds = new Set(connectedEntries.map((e) => e.otherCard.id));
    return boardCards.filter((c) => c.id !== card.id && !connectedIds.has(c.id));
  }, [boardCards, card.id, connectedEntries]);

  const handleImageFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCard(card.id, {
          imageUrl: reader.result,
          imageCaption: card.imageCaption || file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Title & Card Type Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
            htmlFor="modal-card-title"
          >
            Title
          </label>
          <input
            id="modal-card-title"
            type="text"
            value={card.title}
            autoFocus
            placeholder={CARD_TYPE_META[card.type].titlePlaceholder}
            onChange={(e) => updateCard(card.id, { title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100 dark:placeholder:text-stone-500"
          />
        </div>
        <div>
          <label
            className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
            htmlFor="modal-card-type"
          >
            Type
          </label>
          <select
            id="modal-card-type"
            value={card.type}
            onChange={(e) => updateCard(card.id, { type: e.target.value as CardType })}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-medium text-stone-800 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100"
          >
            {CARD_TYPES.map((type) => (
              <option key={type} value={type}>
                {CARD_TYPE_META[type].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Image-first Section when type === 'image' */}
      {card.type === 'image' && (
        <div className="space-y-2.5 rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3.5 dark:border-stone-800 dark:bg-[#161514]">
          <div className="text-[11px] font-semibold text-stone-600 uppercase dark:text-stone-400">
            Image
          </div>
          {card.imageUrl && (
            <img
              src={card.imageUrl}
              alt={card.title}
              className="max-h-64 w-full rounded-lg border border-stone-200 bg-stone-950 object-contain dark:border-stone-700"
            />
          )}
          <input
            type="text"
            value={card.imageUrl ?? ''}
            onChange={(e) => updateCard(card.id, { imageUrl: e.target.value })}
            placeholder="Paste image URL or data URI..."
            className={INPUT_CLASS}
          />
          <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900 dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-300 dark:hover:border-stone-500">
            <span>Choose Local Image File</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageFileSelect}
              className="hidden"
            />
          </label>
          <input
            type="text"
            value={card.imageCaption ?? ''}
            onChange={(e) => updateCard(card.id, { imageCaption: e.target.value })}
            placeholder="Optional short caption..."
            className={INPUT_CLASS}
          />
        </div>
      )}

      {/* Content */}
      <div>
        <label
          className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
          htmlFor="modal-card-body"
        >
          {card.type === 'code'
            ? 'Code Snippet'
            : card.type === 'image'
              ? 'Notes (Optional)'
              : 'Content'}
        </label>
        <textarea
          id="modal-card-body"
          rows={card.type === 'code' ? 7 : card.type === 'image' ? 3 : 5}
          value={card.content}
          placeholder={CARD_TYPE_META[card.type].contentPlaceholder}
          onChange={(e) => updateCard(card.id, { content: e.target.value })}
          className={`mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm leading-relaxed text-stone-800 placeholder:text-stone-400 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100 dark:placeholder:text-stone-500 ${
            card.type === 'code' ? 'font-mono text-xs' : ''
          }`}
        />
      </div>

      {/* Doc Optional Attachment Info */}
      {card.type === 'doc' && (
        <div className="space-y-2 rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3.5 dark:border-stone-800 dark:bg-[#161514]">
          <div className="text-[11px] font-semibold text-stone-600 uppercase dark:text-stone-400">
            Attached Document (Optional)
          </div>
          <input
            type="text"
            value={card.documentName ?? ''}
            onChange={(e) => updateCard(card.id, { documentName: e.target.value })}
            placeholder="File name (e.g., Report.pdf)"
            className={INPUT_CLASS}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={card.documentFormat ?? ''}
              onChange={(e) => updateCard(card.id, { documentFormat: e.target.value })}
              placeholder="Format (PDF, CSV...)"
              className={INPUT_CLASS}
            />
            <input
              type="text"
              value={card.documentSize ?? ''}
              onChange={(e) => updateCard(card.id, { documentSize: e.target.value })}
              placeholder="Size (2.4 MB)"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      )}

      {/* Todolist Checklist Items */}
      {card.type === 'todolist' && (
        <div className="space-y-2 rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3.5 dark:border-stone-800 dark:bg-[#161514]">
          <div className="text-[11px] font-semibold text-stone-600 uppercase dark:text-stone-400">
            Checklist Items
          </div>
          <div className="space-y-1.5">
            {(card.todoItems ?? []).map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleTodoItem(card.id, item.id)}
                  className="h-3.5 w-3.5 rounded accent-red-700"
                />
                <span
                  className={`flex-1 ${
                    item.done
                      ? 'text-stone-400 line-through dark:text-stone-500'
                      : 'text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {item.text}
                </span>
                <button
                  type="button"
                  onClick={() => removeTodoItem(card.id, item.id)}
                  className="rounded p-0.5 text-stone-400 hover:text-red-700 dark:hover:text-red-400"
                  aria-label="Remove task"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTodoItem(card.id, todoDraft);
              setTodoDraft('');
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              type="text"
              value={todoDraft}
              onChange={(e) => setTodoDraft(e.target.value)}
              placeholder="Add checklist task..."
              className={`flex-1 ${INPUT_CLASS}`}
            />
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950"
              aria-label="Add task"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Code Language */}
      {card.type === 'code' && (
        <div>
          <label
            className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
            htmlFor="modal-code-lang"
          >
            Language
          </label>
          <input
            id="modal-code-lang"
            type="text"
            value={card.codeLanguage ?? ''}
            onChange={(e) => updateCard(card.id, { codeLanguage: e.target.value })}
            placeholder="Python, Rust, TypeScript..."
            className={`mt-1 font-mono ${INPUT_CLASS}`}
          />
        </div>
      )}

      {/* Paper Color Swatches */}
      <div>
        <div className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
          Paper Color
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {CARD_COLOR_LIST.map((swatch) => {
            const active = card.color === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setCardsColor([card.id], swatch.id)}
                title={swatch.label}
                aria-label={swatch.label}
                className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-105 ${
                  active
                    ? 'border-red-700 ring-2 ring-red-200 dark:border-red-500 dark:ring-red-900/50'
                    : 'border-stone-300 dark:border-stone-600'
                }`}
                style={{ backgroundColor: swatch.surface }}
              >
                <span
                  className="mx-auto block h-2 w-2 rounded-full"
                  style={{ backgroundColor: swatch.pinHead }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Connected Cards */}
      <div className="rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3.5 dark:border-stone-800 dark:bg-[#161514]">
        <div className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
          Connected Cards ({connectedEntries.length})
        </div>

        {connectedEntries.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {connectedEntries.map(({ thread, otherCard }) => (
              <div
                key={thread.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 dark:border-stone-700 dark:bg-[#1d1b19]"
              >
                <button
                  type="button"
                  onClick={() => setEditingCardId(otherCard.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-xs font-medium text-stone-800 hover:text-red-700 dark:text-stone-100 dark:hover:text-red-400">
                    {getCardDisplayTitle(otherCard)}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-stone-400">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: THREAD_COLORS[thread.color].stroke }}
                    />
                    <span className="truncate">{thread.label || 'Untitled thread'}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingThreadId(thread.id)}
                  className="rounded px-2 py-0.5 text-[11px] font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                >
                  Edit Thread
                </button>
              </div>
            ))}
          </div>
        )}

        {connectableCards.length > 0 && (
          <div className="mt-2.5 flex gap-1.5">
            <select
              value={connectTargetId}
              onChange={(e) => setConnectTargetId(e.target.value)}
              className={`min-w-0 flex-1 ${INPUT_CLASS}`}
              aria-label="Connect to another card"
            >
              <option value="">Connect to another card...</option>
              {connectableCards.map((target) => (
                <option key={target.id} value={target.id}>
                  {getCardDisplayTitle(target)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!connectTargetId}
              onClick={() => {
                if (!connectTargetId) return;
                addThread({ sourceCardId: card.id, targetCardId: connectTargetId });
                setConnectTargetId('');
              }}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Pin
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
