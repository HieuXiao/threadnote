import { useEffect } from 'react';

import { BrandLogoIcon } from '@/components/common/Icons';
import { DataDirectorySetupScreen } from '@/features/settings/DataDirectorySetupScreen';
import { useWorkspacePersistence } from '@/hooks/useWorkspacePersistence';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

export function App() {
  const dataDirectory = useWorkspaceStore((s) => s.storageSettings.dataDirectory);
  const isWorkspaceLoaded = useWorkspaceStore((s) => s.isWorkspaceLoaded);
  const storageError = useWorkspaceStore((s) => s.storageError);
  const setDataDirectory = useWorkspaceStore((s) => s.setDataDirectory);
  const theme = useWorkspaceStore((s) => s.theme);

  useWorkspacePersistence();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  if (!dataDirectory.trim()) {
    return <DataDirectorySetupScreen />;
  }

  if (!isWorkspaceLoaded) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f6f4ef] p-6 text-stone-900 dark:bg-[#161514] dark:text-stone-100">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-[#fdfcf9] p-6 text-center shadow-lg dark:border-stone-800 dark:bg-[#1d1b19]">
          <BrandLogoIcon className="mx-auto h-10 w-10" />
          <h1 className="mt-3 text-sm font-semibold text-stone-900 dark:text-stone-100">
            {storageError ? 'Unable to Open Data Directory' : 'Loading Workspace...'}
          </h1>
          <p className="mt-1 truncate font-mono text-[11px] text-stone-500 dark:text-stone-400">
            {dataDirectory}
          </p>
          {storageError && (
            <>
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {storageError}
              </div>
              <button
                type="button"
                onClick={() => setDataDirectory('')}
                className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
              >
                Choose Another Folder
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return <WorkspaceLayout />;
}
