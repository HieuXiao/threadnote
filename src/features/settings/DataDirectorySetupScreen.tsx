import { type FormEvent, useState } from 'react';

import { BrandLogoIcon, FolderIcon, MoonIcon, SunIcon } from '@/components/common/Icons';
import {
  confirmAndPrepareDataDirectory,
  DEFAULT_DATA_DIRECTORY,
  DEFAULT_DATA_ROOT,
  pickDataDirectoryViaExplorer,
} from '@/services/storageSettingsService';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

/**
 * Mandatory first-launch onboarding gate.
 * Users must choose or confirm where ThreadNote stores its local Data Directory
 * (defaulting to drive C:\) before entering the workspace.
 */
export function DataDirectorySetupScreen() {
  const theme = useWorkspaceStore((s) => s.theme);
  const toggleTheme = useWorkspaceStore((s) => s.toggleTheme);
  const setDataDirectory = useWorkspaceStore((s) => s.setDataDirectory);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [selectedPath, setSelectedPath] = useState(DEFAULT_DATA_DIRECTORY);
  const [hasCustomSelection, setHasCustomSelection] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleBrowseFolder = async () => {
    setErrorMessage(null);
    setIsPicking(true);
    try {
      // Open Explorer at drive C:\ by default until the user picks an existing folder
      const startPath = hasCustomSelection ? selectedPath : DEFAULT_DATA_ROOT;
      const result = await pickDataDirectoryViaExplorer(startPath, { persist: false });
      if (result.cancelled) {
        return;
      }
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      if (result.selectedPath) {
        setSelectedPath(result.selectedPath);
        setHasCustomSelection(true);
      }
    } finally {
      setIsPicking(false);
    }
  };

  const handleConfirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsConfirming(true);
    try {
      const result = await confirmAndPrepareDataDirectory(selectedPath);
      if (!result.ok || !result.selectedPath) {
        setErrorMessage(result.message);
        return;
      }
      setDataDirectory(result.selectedPath);
      pushToast(`Data Directory set to ${result.selectedPath}`, 'success');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleResetDefault = () => {
    setErrorMessage(null);
    setSelectedPath(DEFAULT_DATA_DIRECTORY);
    setHasCustomSelection(false);
  };

  return (
    <div className="relative flex h-screen w-screen items-center justify-center overflow-y-auto bg-[#efe7db] p-6 text-stone-900 dark:bg-[#161514] dark:text-stone-100">
      {/* Subtle Light/Dark toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="absolute top-4 right-4 flex items-center gap-1.5 rounded-lg border border-stone-300/80 bg-[#fdfcf9]/90 px-2.5 py-1.5 text-xs font-medium text-stone-700 shadow-xs transition-colors hover:bg-white dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-200 dark:hover:bg-stone-800"
      >
        {theme === 'dark' ? (
          <>
            <SunIcon className="h-3.5 w-3.5 text-amber-400" />
            <span>Light</span>
          </>
        ) : (
          <>
            <MoonIcon className="h-3.5 w-3.5 text-stone-600" />
            <span>Dark</span>
          </>
        )}
      </button>

      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200/95 bg-[#fdfcf9] shadow-2xl dark:border-stone-800 dark:bg-[#1d1b19]">
        {/* Header */}
        <div className="border-b border-stone-200/80 px-6 py-5 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <BrandLogoIcon className="h-9 w-9 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-red-700 uppercase dark:text-red-400">
                First-Time Setup
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                Choose Your Storage Location
              </h1>
            </div>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            Before using ThreadNote, choose the folder where your boards, notes, images, and local
            database will be stored. You can change this anytime in Settings.
          </p>
        </div>

        {/* Body */}
        <form onSubmit={handleConfirm} className="space-y-4 px-6 py-5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="setup-data-dir"
                className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400"
              >
                Data Directory
              </label>
              <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                Default root: {DEFAULT_DATA_ROOT}
              </span>
            </div>

            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 focus-within:border-red-700 dark:border-stone-700 dark:bg-[#161514]">
                <FolderIcon className="h-4 w-4 shrink-0 text-stone-400 dark:text-stone-500" />
                <input
                  id="setup-data-dir"
                  type="text"
                  value={selectedPath}
                  onChange={(e) => {
                    setSelectedPath(e.target.value);
                    setHasCustomSelection(true);
                    setErrorMessage(null);
                  }}
                  placeholder={DEFAULT_DATA_DIRECTORY}
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500"
                />
              </div>

              <button
                type="button"
                onClick={handleBrowseFolder}
                disabled={isPicking || isConfirming}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <FolderIcon className="h-3.5 w-3.5" />
                {isPicking ? 'Opening...' : 'Choose Folder...'}
              </button>
            </div>

            {selectedPath.trim() !== DEFAULT_DATA_DIRECTORY && (
              <button
                type="button"
                onClick={handleResetDefault}
                className="mt-2 text-[11px] font-medium text-stone-500 underline-offset-2 hover:text-stone-800 hover:underline dark:text-stone-400 dark:hover:text-stone-200"
              >
                Reset to default ({DEFAULT_DATA_DIRECTORY})
              </button>
            )}
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#f6f4ef] px-3.5 py-3 text-[11px] leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-[#161514] dark:text-stone-400">
            All user data is kept inside your chosen folder — separate from the ThreadNote
            application installation directory — so your notes remain portable and easy to back up.
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {/* Footer Action */}
          <div className="flex items-center justify-end border-t border-stone-200/80 pt-4 dark:border-stone-800">
            <button
              type="submit"
              disabled={isConfirming || isPicking || !selectedPath.trim()}
              className="inline-flex items-center justify-center rounded-lg bg-stone-900 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
            >
              {isConfirming ? 'Preparing Folder...' : 'Confirm & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
