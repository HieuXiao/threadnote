import { useEffect } from 'react';

import { DataDirectorySetupScreen } from '@/features/settings/DataDirectorySetupScreen';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';

export function App() {
  const dataDirectory = useWorkspaceStore((s) => s.storageSettings.dataDirectory);
  const theme = useWorkspaceStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  if (!dataDirectory.trim()) {
    return <DataDirectorySetupScreen />;
  }

  return <WorkspaceLayout />;
}
