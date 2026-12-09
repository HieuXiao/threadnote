import { useMemo, useState } from 'react';

import {
  ExternalLinkIcon,
  FolderIcon,
  GridIcon,
  MoonIcon,
  RestoreIcon,
  SettingsIcon,
  SunIcon,
  TrashIcon,
} from '@/components/common/Icons';
import { Modal } from '@/components/common/Modal';
import {
  getPlannedDirectorySubfolders,
  openDataDirectoryInExplorer,
  pickDataDirectoryViaExplorer,
} from '@/services/storageSettingsService';
import { getTrashDaysRemaining, useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type CanvasBackground, type ThemeMode, TRASH_RETENTION_DAYS } from '@/types';
import { THREAD_COLOR_LIST } from '@/utils/cardStyles';
import { formatDateShort } from '@/utils/date';

type SettingsTab = 'storage' | 'appearance' | 'trash' | 'shortcuts';

const SHORTCUTS = [
  { keys: 'Hold Title Header', desc: 'Drag and reposition a note card' },
  { keys: 'Click Card Body', desc: 'Open note details to edit title, content & color' },
  { keys: 'Hover Image (2s)', desc: 'Preview notes attached to an Image card' },
  { keys: 'Drag Pushpin', desc: 'Pin a visual thread between two cards' },
  { keys: 'Drag Thread Label', desc: 'Slide a thread note along the string' },
  { keys: 'Click Thread', desc: 'Edit thread label, layer, color & direction' },
  { keys: '2-Finger Swipe', desc: 'Pan the corkboard canvas on touchpad' },
  { keys: '2-Finger Pinch', desc: 'Zoom in / out smoothly on touchpad (or Ctrl + Scroll)' },
  { keys: 'Drag Empty Board', desc: 'Pan the corkboard with mouse (or hold Space)' },
  { keys: 'Shift + Drag', desc: 'Box-select multiple cards (marquee)' },
  { keys: 'Ctrl + K', desc: 'Focus board search bar' },
  { keys: 'Ctrl + Z / Ctrl + Y', desc: 'Undo / Redo canvas changes' },
  { keys: 'Ctrl + 0', desc: 'Fit entire board to screen' },
  { keys: 'Delete / Backspace', desc: 'Delete selected card(s) or thread' },
];

export function SettingsModal() {
  const settingsOpen = useWorkspaceStore((s) => s.settingsOpen);
  const setSettingsOpen = useWorkspaceStore((s) => s.setSettingsOpen);
  const theme = useWorkspaceStore((s) => s.theme);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const storageSettings = useWorkspaceStore((s) => s.storageSettings);
  const canvasPreferences = useWorkspaceStore((s) => s.canvasPreferences);
  const boards = useWorkspaceStore((s) => s.boards);
  const cards = useWorkspaceStore((s) => s.cards);
  const threads = useWorkspaceStore((s) => s.threads);

  const setDataDirectory = useWorkspaceStore((s) => s.setDataDirectory);
  const setCanvasBackground = useWorkspaceStore((s) => s.setCanvasBackground);
  const toggleMinimap = useWorkspaceStore((s) => s.toggleMinimap);
  const setDefaultThreadColor = useWorkspaceStore((s) => s.setDefaultThreadColor);
  const setShowPinShadows = useWorkspaceStore((s) => s.setShowPinShadows);
  const restoreBoardFromTrash = useWorkspaceStore((s) => s.restoreBoardFromTrash);
  const permanentlyDeleteBoard = useWorkspaceStore((s) => s.permanentlyDeleteBoard);
  const emptyTrash = useWorkspaceStore((s) => s.emptyTrash);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<SettingsTab>('storage');
  const [isPickingDir, setIsPickingDir] = useState(false);
  const [isOpeningDir, setIsOpeningDir] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'info' | 'error';
    text: string;
  } | null>(null);

  const plannedFolders = getPlannedDirectorySubfolders();
  const activeBoardCount = useMemo(() => boards.filter((b) => !b.isTrashed).length, [boards]);
  const trashedBoards = useMemo(() => boards.filter((b) => b.isTrashed), [boards]);

  const handleChangeDirectory = async () => {
    setIsPickingDir(true);
    try {
      const result = await pickDataDirectoryViaExplorer(storageSettings.dataDirectory);
      if (result.cancelled) {
        return;
      }
      if (!result.ok) {
        setStatusNotice({ tone: 'error', text: result.message });
        pushToast(result.message, 'warning');
        return;
      }
      if (result.selectedPath) {
        setDataDirectory(result.selectedPath);
        setStatusNotice({
          tone: 'info',
          text: `Data Directory set to "${result.selectedPath}". Note: SQLite data persistence will be connected in the storage phase.`,
        });
        pushToast('Data Directory updated via Explorer', 'success');
      }
    } finally {
      setIsPickingDir(false);
    }
  };

  const handleOpenDirectory = async () => {
    setIsOpeningDir(true);
    try {
      const result = await openDataDirectoryInExplorer(storageSettings.dataDirectory);
      if (!result.ok) {
        setStatusNotice({ tone: 'error', text: result.message });
        pushToast(result.message, 'warning');
        return;
      }
      setStatusNotice({ tone: 'info', text: result.message });
      pushToast('Opened Data Directory in Explorer', 'info');
    } finally {
      setIsOpeningDir(false);
    }
  };

  return (
    <Modal
      open={settingsOpen}
      title="Settings"
      subtitle="Manage Data Storage, Light/Dark appearance, Trash recovery, and shortcuts."
      onClose={() => setSettingsOpen(false)}
      maxWidthClass="max-w-3xl"
      bodyClassName="p-0"
    >
      <div className="flex h-[540px] max-h-[76vh] flex-col sm:flex-row">
        {/* Left Navigation Rail */}
        <nav
          className="flex shrink-0 flex-row gap-1 border-b border-stone-200/80 bg-[#f6f4ef] p-2.5 sm:w-48 sm:flex-col sm:border-r sm:border-b-0 dark:border-stone-800 dark:bg-[#161514]"
          aria-label="Settings categories"
        >
          <TabButton
            active={activeTab === 'storage'}
            icon={<FolderIcon className="h-4 w-4" />}
            label="Data Storage"
            onClick={() => setActiveTab('storage')}
          />
          <TabButton
            active={activeTab === 'appearance'}
            icon={
              theme === 'dark' ? (
                <MoonIcon className="h-4 w-4" />
              ) : (
                <SunIcon className="h-4 w-4" />
              )
            }
            label="Appearance"
            onClick={() => setActiveTab('appearance')}
          />
          <TabButton
            active={activeTab === 'trash'}
            icon={<TrashIcon className="h-4 w-4" />}
            label="Trash"
            badge={trashedBoards.length || undefined}
            onClick={() => setActiveTab('trash')}
          />
          <TabButton
            active={activeTab === 'shortcuts'}
            icon={<GridIcon className="h-4 w-4" />}
            label="Shortcuts"
            onClick={() => setActiveTab('shortcuts')}
          />
        </nav>

        {/* Right Tab Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'storage' && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Data Directory
                  </h3>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                    SQLite Persistence Pending
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                  Choose a folder on your computer via Windows Explorer where ThreadNote will store
                  your SQLite database, boards, notes, and attachments.
                </p>
              </div>

              {/* Current Directory & Explorer Actions */}
              <div className="rounded-xl border border-stone-200 bg-[#f6f4ef] p-4 dark:border-stone-800 dark:bg-[#161514]">
                <div className="text-[10px] font-semibold tracking-wider text-stone-500 uppercase dark:text-stone-400">
                  Current Data Directory
                </div>
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 font-mono text-xs text-stone-800 dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-200">
                  <FolderIcon className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-500" />
                  <span
                    className={`truncate ${
                      storageSettings.dataDirectory
                        ? ''
                        : 'font-sans italic text-stone-400 dark:text-stone-500'
                    }`}
                  >
                    {storageSettings.dataDirectory ||
                      'No folder selected yet — click Change Directory to browse'}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPickingDir}
                    onClick={handleChangeDirectory}
                    className="flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
                  >
                    <FolderIcon className="h-3.5 w-3.5" />
                    {isPickingDir ? 'Opening Explorer...' : 'Change Directory'}
                  </button>

                  <button
                    type="button"
                    disabled={!storageSettings.dataDirectory || isOpeningDir}
                    onClick={handleOpenDirectory}
                    className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-200 dark:hover:bg-stone-800"
                  >
                    <ExternalLinkIcon className="h-3.5 w-3.5" />
                    {isOpeningDir ? 'Opening...' : 'Open Directory'}
                  </button>
                </div>

                {statusNotice && (
                  <div
                    className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                      statusNotice.tone === 'error'
                        ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                        : 'border-stone-200 bg-white text-stone-600 dark:border-stone-700 dark:bg-[#1d1b19] dark:text-stone-300'
                    }`}
                  >
                    {statusNotice.text}
                  </div>
                )}
              </div>

              {/* Workspace Metrics */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <StorageMetric label="Active Boards" value={String(activeBoardCount)} />
                <StorageMetric label="Note Cards" value={String(cards.length)} />
                <StorageMetric label="Threads" value={String(threads.length)} />
                <StorageMetric label="Session Mode" value="In-Memory" />
              </div>

              {/* Planned Directory Structure */}
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-stone-500 uppercase dark:text-stone-400">
                  Planned Local-First Directory Layout
                </div>
                <div className="mt-2 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-[#161514]">
                  {plannedFolders.map((folder) => (
                    <div
                      key={folder.category}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <code className="font-mono font-medium text-stone-800 dark:text-stone-200">
                        {folder.relativePath}/
                      </code>
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        {folder.purpose}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Application Theme
                </h3>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  Switch between warm daylight studio cork and low-glare dark mode.
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <ThemePreviewCard
                    mode="light"
                    active={theme === 'light'}
                    title="Light Mode"
                    description="Warm archival paper & natural corkboard"
                    onSelect={() => setTheme('light')}
                  />
                  <ThemePreviewCard
                    mode="dark"
                    active={theme === 'dark'}
                    title="Dark Mode"
                    description="Espresso charcoal chrome & smoked corkboard"
                    onSelect={() => setTheme('dark')}
                  />
                </div>
              </div>

              {/* Corkboard Surface */}
              <div className="border-t border-stone-200/80 pt-5 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                      Board Surface Texture
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Choose between tactile corkboard or dot paper.
                    </div>
                  </div>
                  <div className="flex rounded-lg border border-stone-200 bg-[#f6f4ef] p-0.5 dark:border-stone-700 dark:bg-[#161514]">
                    {(
                      [
                        { id: 'cork', label: 'Natural Cork' },
                        { id: 'cork-grid', label: 'Cork + Grid' },
                        { id: 'paper-dots', label: 'Dot Paper' },
                      ] as Array<{ id: CanvasBackground; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCanvasBackground(opt.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          canvasPreferences.background === opt.id
                            ? 'bg-white text-stone-900 shadow-2xs dark:bg-stone-800 dark:text-stone-100'
                            : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Default Thread Color */}
              <div className="border-t border-stone-200/80 pt-5 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                      Default Thread Color
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Color used for newly pinned visual strings.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {THREAD_COLOR_LIST.map((token) => (
                      <button
                        key={token.id}
                        type="button"
                        onClick={() => setDefaultThreadColor(token.id)}
                        title={token.label}
                        className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-105 ${
                          canvasPreferences.defaultThreadColor === token.id
                            ? 'border-stone-900 ring-2 ring-stone-300 dark:border-white dark:ring-stone-600'
                            : 'border-white dark:border-stone-700'
                        }`}
                        style={{ backgroundColor: token.stroke }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 border-t border-stone-200/80 pt-5 dark:border-stone-800">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                      Show Canvas Minimap
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Display interactive board navigation preview in the corner.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={canvasPreferences.showMinimap}
                    onChange={toggleMinimap}
                    className="h-4 w-4 accent-red-700"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                      Paper & Thread Drop Shadows
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Tactile elevation shadows beneath cards, pushpins, and strings.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={canvasPreferences.showPinShadows}
                    onChange={(e) => setShowPinShadows(e.target.checked)}
                    className="h-4 w-4 accent-red-700"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'trash' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      Trash
                    </h3>
                    <span className="rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                      Auto-deletes after {TRASH_RETENTION_DAYS} days
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    Deleted boards are retained temporarily for {TRASH_RETENTION_DAYS} days before
                    being permanently removed.
                  </p>
                </div>

                {trashedBoards.length > 0 && (
                  <button
                    type="button"
                    onClick={emptyTrash}
                    className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    Empty Trash
                  </button>
                )}
              </div>

              {trashedBoards.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-[#f6f4ef] px-4 py-12 text-center dark:border-stone-700 dark:bg-[#161514]">
                  <TrashIcon className="h-7 w-7 text-stone-300 dark:text-stone-600" />
                  <p className="mt-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                    Trash is empty
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    Any board you delete will stay here for {TRASH_RETENTION_DAYS} days.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {trashedBoards.map((board) => {
                    const daysLeft = getTrashDaysRemaining(board.trashedAt);
                    const boardCardsCount = cards.filter((c) => c.boardId === board.id).length;
                    return (
                      <div
                        key={board.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f6f4ef] px-3.5 py-3 dark:border-stone-800 dark:bg-[#161514]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-stone-900 dark:text-stone-100">
                            {board.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                            <span>{boardCardsCount} notes</span>
                            <span>·</span>
                            {board.trashedAt && (
                              <>
                                <span>Deleted {formatDateShort(board.trashedAt)}</span>
                                <span>·</span>
                              </>
                            )}
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} remaining
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => restoreBoardFromTrash(board.id)}
                            className="flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-200 dark:hover:bg-stone-800"
                          >
                            <RestoreIcon className="h-3 w-3" />
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => permanentlyDeleteBoard(board.id)}
                            className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                          >
                            <TrashIcon className="h-3 w-3" />
                            Delete Now
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Keyboard & Canvas Shortcuts
                </h3>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  Navigate, multi-select, move, and thread cards quickly on desktop.
                </p>
              </div>

              <div className="space-y-1.5">
                {SHORTCUTS.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between gap-3 rounded-lg border border-stone-200/80 bg-[#f6f4ef] px-3 py-2 text-xs dark:border-stone-800 dark:bg-[#161514]"
                  >
                    <span className="text-stone-600 dark:text-stone-300">{item.desc}</span>
                    <kbd className="shrink-0 rounded border border-stone-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-700 dark:border-stone-700 dark:bg-[#24211e] dark:text-stone-200">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Footer */}
      <div className="flex items-center justify-between border-t border-stone-200/80 bg-[#f6f4ef] px-5 py-3 dark:border-stone-800 dark:bg-[#161514]">
        <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
          <SettingsIcon className="h-3.5 w-3.5" />
          <span>ThreadNote Desktop v0.1.0</span>
        </div>
        <button
          type="button"
          onClick={() => setSettingsOpen(false)}
          className="rounded-lg bg-stone-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}

function TabButton({
  active,
  icon,
  label,
  badge,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
        active
          ? 'bg-white text-stone-950 shadow-2xs ring-1 ring-stone-200/90 dark:bg-[#262320] dark:text-stone-100 dark:ring-stone-700'
          : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/70 dark:hover:text-stone-100'
      }`}
    >
      <span className={active ? 'text-red-700 dark:text-red-400' : ''}>{icon}</span>
      <span className="flex-1">{label}</span>
      {badge !== undefined && (
        <span className="rounded-full bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          {badge}
        </span>
      )}
    </button>
  );
}

function ThemePreviewCard({
  mode,
  active,
  title,
  description,
  onSelect,
}: {
  mode: ThemeMode;
  active: boolean;
  title: string;
  description: string;
  onSelect: () => void;
}) {
  const isDarkPreview = mode === 'dark';
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex flex-col overflow-hidden rounded-xl border-2 text-left transition-all ${
        active
          ? 'border-red-700 ring-2 ring-red-200 dark:border-red-500 dark:ring-red-900/50'
          : 'border-stone-200 hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600'
      }`}
    >
      <div
        className={`flex h-20 w-full border-b ${
          isDarkPreview ? 'border-stone-800 bg-[#382c22]' : 'border-stone-200 bg-[#d9c09d]'
        }`}
      >
        <div
          className={`w-10 border-r p-1.5 ${
            isDarkPreview ? 'border-stone-800 bg-[#161514]' : 'border-stone-200 bg-[#f6f4ef]'
          }`}
        >
          <div className="h-1.5 w-5 rounded bg-red-600" />
          <div
            className={`mt-1.5 h-1 w-6 rounded ${isDarkPreview ? 'bg-stone-700' : 'bg-stone-300'}`}
          />
          <div
            className={`mt-1 h-1 w-4 rounded ${isDarkPreview ? 'bg-stone-800' : 'bg-stone-200'}`}
          />
        </div>
        <div className="relative flex-1 p-2">
          <div className="absolute top-3 left-3 h-7 w-12 rounded-xs bg-[#fffdf8] shadow-xs" />
          <div className="absolute right-3 bottom-3 h-7 w-12 rounded-xs bg-[#fef9db] shadow-xs" />
          <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M36 16 Q58 34 78 44" fill="none" stroke="#B91C1C" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

      <div className="flex items-start justify-between gap-2 bg-white p-3 dark:bg-[#1d1b19]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
            {isDarkPreview ? (
              <MoonIcon className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <SunIcon className="h-3.5 w-3.5 text-amber-600" />
            )}
            <span>{title}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">{description}</p>
        </div>
      </div>
    </button>
  );
}

function StorageMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-200/80 bg-[#f6f4ef] p-2.5 dark:border-stone-800 dark:bg-[#161514]">
      <div className="text-[10px] font-medium text-stone-500 uppercase dark:text-stone-400">
        {label}
      </div>
      <div className="mt-1 truncate text-xs font-semibold text-stone-900 dark:text-stone-100">
        {value}
      </div>
    </div>
  );
}
