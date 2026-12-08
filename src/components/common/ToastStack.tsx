import { CloseIcon } from '@/components/common/Icons';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

export function ToastStack() {
  const toasts = useWorkspaceStore((s) => s.toasts);
  const dismissToast = useWorkspaceStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-5 bottom-5 z-50 flex flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/70 dark:bg-emerald-950/90 dark:text-emerald-100'
            : toast.tone === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/90 dark:text-amber-100'
              : 'border-stone-200 bg-[#fdfcf9] text-stone-800 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-100';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-lg ${toneStyles}`}
          >
            <span className="flex-1 leading-relaxed">{toast.title}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
