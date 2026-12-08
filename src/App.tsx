import { env } from '@/lib/env';
import { isTauriRuntime } from '@/services/runtime';

export function App() {
  const runtimeLabel = isTauriRuntime() ? 'Tauri Desktop Runtime' : 'Browser Preview Runtime';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-6 text-neutral-100">
      <div className="w-full max-w-md rounded-xl border border-neutral-800 bg-neutral-900/70 p-8 shadow-lg">
        <p className="text-xs font-medium tracking-widest text-sky-400 uppercase">
          Project Initialized
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">{env.appName}</h1>
        <p className="mt-2 text-sm text-neutral-400">
          Local-first visual knowledge management desktop foundation.
        </p>
        <dl className="mt-6 space-y-2 border-t border-neutral-800 pt-4 text-xs text-neutral-400">
          <div className="flex justify-between">
            <dt>Runtime</dt>
            <dd className="font-mono text-neutral-200">{runtimeLabel}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Mode</dt>
            <dd className="font-mono text-neutral-200">{env.mode}</dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
