import { PinIcon, SwapIcon, TrashIcon } from '@/components/common/Icons';
import { Modal } from '@/components/common/Modal';
import { MAX_LABEL_POSITION, MIN_LABEL_POSITION } from '@/features/connections/threadGeometry';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type ThreadDirection, type ThreadLayer } from '@/types';
import {
  getCardDisplayTitle,
  THREAD_COLOR_LIST,
  THREAD_DIRECTION_LABELS,
} from '@/utils/cardStyles';

const DIRECTIONS: ThreadDirection[] = ['forward', 'bidirectional', 'none'];

const LAYER_OPTIONS: Array<{ id: ThreadLayer; label: string; hint: string }> = [
  { id: 'behind', label: 'Behind Cards', hint: 'Default' },
  { id: 'front', label: 'In Front of Cards', hint: 'On top' },
];

export function ThreadEditorModal() {
  const editingThreadId = useWorkspaceStore((s) => s.editingThreadId);
  const threads = useWorkspaceStore((s) => s.threads);
  const cards = useWorkspaceStore((s) => s.cards);

  const setEditingThreadId = useWorkspaceStore((s) => s.setEditingThreadId);
  const setEditingCardId = useWorkspaceStore((s) => s.setEditingCardId);
  const updateThread = useWorkspaceStore((s) => s.updateThread);
  const swapThreadDirection = useWorkspaceStore((s) => s.swapThreadDirection);
  const deleteThread = useWorkspaceStore((s) => s.deleteThread);

  const thread = editingThreadId ? (threads.find((t) => t.id === editingThreadId) ?? null) : null;
  const sourceCard = thread ? cards.find((c) => c.id === thread.sourceCardId) : null;
  const targetCard = thread ? cards.find((c) => c.id === thread.targetCardId) : null;

  return (
    <Modal
      open={Boolean(thread)}
      title="Edit Thread Connection"
      subtitle="Customize label, placement, layering, color, and direction."
      onClose={() => setEditingThreadId(null)}
      maxWidthClass="max-w-md"
    >
      {thread && (
        <div className="space-y-4">
          {/* Endpoints */}
          <div className="rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3 dark:border-stone-800 dark:bg-[#161514]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
              <span>Connected Notes</span>
              <button
                type="button"
                onClick={() => swapThreadDirection(thread.id)}
                className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-white hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <SwapIcon className="h-3 w-3" />
                Swap
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => sourceCard && setEditingCardId(sourceCard.id)}
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-stone-800 hover:border-red-300 dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-100"
              >
                <PinIcon className="h-3 w-3 shrink-0 text-red-700 dark:text-red-400" />
                <span className="truncate">
                  {sourceCard ? getCardDisplayTitle(sourceCard) : 'Source'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => targetCard && setEditingCardId(targetCard.id)}
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-stone-800 hover:border-red-300 dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-100"
              >
                <PinIcon className="h-3 w-3 shrink-0 text-red-700 dark:text-red-400" />
                <span className="truncate">
                  {targetCard ? getCardDisplayTitle(targetCard) : 'Target'}
                </span>
              </button>
            </div>
          </div>

          {/* Label */}
          <div>
            <label
              className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
              htmlFor="modal-thread-label"
            >
              Label
            </label>
            <input
              id="modal-thread-label"
              type="text"
              value={thread.label}
              autoFocus
              onChange={(e) => updateThread(thread.id, { label: e.target.value })}
              placeholder="e.g., Supports, Derives From..."
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-900 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100"
            />
          </div>

          {/* Label Position along Thread */}
          <div className="rounded-xl border border-stone-200/80 bg-[#f6f4ef] p-3 dark:border-stone-800 dark:bg-[#161514]">
            <div className="flex items-center justify-between">
              <label
                className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
                htmlFor="modal-thread-label-pos"
              >
                Label Position ({Math.round(thread.labelPosition * 100)}%)
              </label>
              <button
                type="button"
                onClick={() => updateThread(thread.id, { labelPosition: 0.5 })}
                className="text-[11px] font-medium text-red-700 hover:underline dark:text-red-400"
              >
                Center
              </button>
            </div>
            <input
              id="modal-thread-label-pos"
              type="range"
              min={MIN_LABEL_POSITION}
              max={MAX_LABEL_POSITION}
              step={0.01}
              value={thread.labelPosition}
              onChange={(e) =>
                updateThread(thread.id, { labelPosition: Number(e.target.value) })
              }
              className="mt-2 w-full accent-red-700"
            />
            <p className="mt-1 text-[10px] text-stone-400 dark:text-stone-500">
              Tip: You can also drag the label pill directly along the thread on the canvas.
            </p>
          </div>

          {/* Thread Layer (Behind vs In Front of Cards) */}
          <div>
            <div className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
              Thread Position
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {LAYER_OPTIONS.map((opt) => {
                const active = thread.layer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateThread(thread.id, { layer: opt.id })}
                    className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-950'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-[#161514] dark:text-stone-300 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div>{opt.label}</div>
                    <div
                      className={`text-[10px] font-normal ${
                        active
                          ? 'text-stone-300 dark:text-stone-600'
                          : 'text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              className="block text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400"
              htmlFor="modal-thread-desc"
            >
              Description
            </label>
            <textarea
              id="modal-thread-desc"
              rows={2}
              value={thread.description}
              onChange={(e) => updateThread(thread.id, { description: e.target.value })}
              placeholder="Explain how these cards relate..."
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs leading-relaxed text-stone-800 focus:border-red-700 focus:outline-none dark:border-stone-700 dark:bg-[#161514] dark:text-stone-100"
            />
          </div>

          {/* Color */}
          <div>
            <div className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
              String Color
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {THREAD_COLOR_LIST.map((token) => (
                <button
                  key={token.id}
                  type="button"
                  onClick={() => updateThread(thread.id, { color: token.id })}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                    thread.color === token.id
                      ? 'border-red-700 bg-red-50/70 text-stone-900 dark:border-red-500 dark:bg-red-950/50 dark:text-stone-100'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-[#161514] dark:text-stone-300 dark:hover:bg-stone-800'
                  }`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: token.stroke }}
                  />
                  <span className="truncate">{token.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Direction */}
          <div>
            <div className="text-[11px] font-semibold text-stone-500 uppercase dark:text-stone-400">
              Direction
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {DIRECTIONS.map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => updateThread(thread.id, { direction: dir })}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    thread.direction === dir
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-950'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-[#161514] dark:text-stone-300 dark:hover:bg-stone-800'
                  }`}
                >
                  {THREAD_DIRECTION_LABELS[dir]}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-stone-400 dark:text-stone-500">
              Use Swap above to reverse a one-way arrow.
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-stone-200/80 pt-3 dark:border-stone-800">
            <button
              type="button"
              onClick={() => deleteThread(thread.id)}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Delete Thread
            </button>

            <button
              type="button"
              onClick={() => setEditingThreadId(null)}
              className="rounded-lg bg-stone-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
