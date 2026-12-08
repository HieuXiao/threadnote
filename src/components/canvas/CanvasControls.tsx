import { GridIcon, MapIcon, MaximizeIcon, MinusIcon, PlusIcon } from '@/components/common/Icons';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type CanvasBackground } from '@/types';

const BACKGROUND_CYCLE: CanvasBackground[] = ['cork', 'cork-grid', 'paper-dots'];

const BACKGROUND_LABELS: Record<CanvasBackground, string> = {
  cork: 'Natural Cork',
  'cork-grid': 'Cork + Grid',
  'paper-dots': 'Dot Paper',
};

interface CanvasControlsProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToScreen: () => void;
}

export function CanvasControls({
  scale,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToScreen,
}: CanvasControlsProps) {
  const canvasPreferences = useWorkspaceStore((s) => s.canvasPreferences);
  const setCanvasBackground = useWorkspaceStore((s) => s.setCanvasBackground);
  const toggleMinimap = useWorkspaceStore((s) => s.toggleMinimap);

  const cycleBackground = () => {
    const idx = BACKGROUND_CYCLE.indexOf(canvasPreferences.background);
    const next = BACKGROUND_CYCLE[(idx + 1) % BACKGROUND_CYCLE.length] ?? 'cork';
    setCanvasBackground(next);
  };

  return (
    <div className="pointer-events-auto absolute bottom-4 left-4 z-20 flex items-center gap-2 select-none">
      {/* Zoom & Fit Controls */}
      <div className="flex items-center rounded-xl border border-stone-300/90 bg-[#fdfcf9]/95 p-1 shadow-md backdrop-blur-xs dark:border-stone-700 dark:bg-[#1d1b19]/95">
        <button
          type="button"
          onClick={onZoomOut}
          className="rounded-lg p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          title="Zoom Out (Ctrl -)"
          aria-label="Zoom out"
        >
          <MinusIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          className="min-w-[46px] rounded-lg px-1.5 py-1 text-center font-mono text-[11px] font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
          title="Reset Zoom to 100%"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          className="rounded-lg p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          title="Zoom In (Ctrl +)"
          aria-label="Zoom in"
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </button>
        <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />
        <button
          type="button"
          onClick={onFitToScreen}
          className="rounded-lg p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          title="Fit Board to Screen (Ctrl 0)"
          aria-label="Fit to screen"
        >
          <MaximizeIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Surface & Minimap Toggles */}
      <div className="hidden items-center rounded-xl border border-stone-300/90 bg-[#fdfcf9]/95 p-1 shadow-md backdrop-blur-xs sm:flex dark:border-stone-700 dark:bg-[#1d1b19]/95">
        <button
          type="button"
          onClick={cycleBackground}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          title="Cycle corkboard surface"
        >
          <GridIcon className="h-3.5 w-3.5" />
          <span>{BACKGROUND_LABELS[canvasPreferences.background]}</span>
        </button>
        <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />
        <button
          type="button"
          onClick={toggleMinimap}
          className={`rounded-lg p-1.5 transition-colors ${
            canvasPreferences.showMinimap
              ? 'bg-stone-200/80 text-stone-900 dark:bg-stone-700 dark:text-stone-100'
              : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
          }`}
          title={canvasPreferences.showMinimap ? 'Hide Minimap' : 'Show Minimap'}
          aria-label="Toggle minimap"
        >
          <MapIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
