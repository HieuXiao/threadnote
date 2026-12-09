import { type ReactNode, useEffect } from 'react';

import { CloseIcon } from '@/components/common/Icons';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  bodyClassName?: string;
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
  bodyClassName = 'min-h-0 flex-1 overflow-y-auto px-5 py-4',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[2px] dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`flex max-h-[88vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#fdfcf9] shadow-2xl dark:border-stone-800 dark:bg-[#1d1b19]`}
      >
        <div className="flex shrink-0 items-start justify-between border-b border-stone-200/90 px-5 py-4 dark:border-stone-800">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            aria-label="Close modal"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <div className={bodyClassName}>{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-stone-200/90 bg-[#fdfcf9] px-5 py-3.5 dark:border-stone-800 dark:bg-[#1d1b19]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
