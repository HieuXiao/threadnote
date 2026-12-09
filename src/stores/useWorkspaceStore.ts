import { create } from 'zustand';

import { getInitialStorageSettings } from '@/services/storageSettingsService';
import { type PersistedWorkspaceSnapshot } from '@/services/workspacePersistenceService';
import {
  type Board,
  type CanvasBackground,
  type CanvasPreferences,
  type CardColor,
  type CardType,
  type CreateCardInput,
  type CreateThreadInput,
  type NoteCard,
  type StorageSettingsState,
  type ThemeMode,
  type ThreadColor,
  type ThreadConnection,
  TRASH_RETENTION_DAYS,
  type ViewportState,
} from '@/types';
import { CARD_TYPE_META } from '@/utils/cardStyles';
import { clampZoom, MIN_CARD_HEIGHT, MIN_CARD_WIDTH } from '@/utils/geometry';
import { createId } from '@/utils/id';

export interface ToastMessage {
  id: string;
  title: string;
  tone: 'info' | 'success' | 'warning';
}

interface BoardSnapshot {
  boardId: string;
  cards: NoteCard[];
  threads: ThreadConnection[];
}

const MAX_HISTORY = 40;
const THEME_STORAGE_KEY = 'threadnote.theme';
const RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function getTrashDaysRemaining(trashedAt?: string): number {
  if (!trashedAt) return TRASH_RETENTION_DAYS;
  const elapsedMs = Date.now() - new Date(trashedAt).getTime();
  const remainingMs = RETENTION_MS - elapsedMs;
  return Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
}

function purgeExpiredTrashedBoards(
  boards: Board[],
  cards: NoteCard[],
  threads: ThreadConnection[],
): { boards: Board[]; cards: NoteCard[]; threads: ThreadConnection[] } {
  const expiredIds = new Set(
    boards
      .filter((b) => {
        if (!b.isTrashed || !b.trashedAt) return false;
        return Date.now() - new Date(b.trashedAt).getTime() >= RETENTION_MS;
      })
      .map((b) => b.id),
  );
  if (expiredIds.size === 0) return { boards, cards, threads };
  return {
    boards: boards.filter((b) => !expiredIds.has(b.id)),
    cards: cards.filter((c) => !expiredIds.has(c.boardId)),
    threads: threads.filter((t) => !expiredIds.has(t.boardId)),
  };
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

function persistTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write errors
  }
}

interface WorkspaceState {
  // Core domain data
  boards: Board[];
  cards: NoteCard[];
  threads: ThreadConnection[];

  // UI state
  activeBoardId: string;
  sidebarCollapsed: boolean;
  settingsOpen: boolean;
  theme: ThemeMode;
  searchQuery: string;
  editingCardId: string | null;
  editingThreadId: string | null;

  // Selection state
  selectedCardIds: string[];
  selectedThreadId: string | null;

  // Viewport per board
  viewports: Record<string, ViewportState>;
  fitRequestNonce: number;

  // Undo / Redo
  undoStack: BoardSnapshot[];
  redoStack: BoardSnapshot[];

  // Preferences & storage
  canvasPreferences: CanvasPreferences;
  storageSettings: StorageSettingsState;
  isWorkspaceLoaded: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  storageError: string | null;

  // Toasts
  toasts: ToastMessage[];

  // Persistence lifecycle actions
  setWorkspaceLoading: () => void;
  hydrateWorkspace: (snapshot: PersistedWorkspaceSnapshot) => boolean;
  setSaveStatus: (status: 'idle' | 'saving' | 'saved' | 'error', error?: string | null) => void;

  // Navigation & Modal actions
  openBoard: (boardId: string) => void;
  toggleSidebar: () => void;
  setSettingsOpen: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSearchQuery: (query: string) => void;
  setEditingCardId: (cardId: string | null) => void;
  setEditingThreadId: (threadId: string | null) => void;

  // Board actions
  createBoard: (title?: string) => string;
  renameBoard: (boardId: string, title: string) => void;
  reorderBoards: (sourceBoardId: string, targetBoardId: string) => void;
  duplicateBoard: (boardId: string) => string | null;
  moveBoardToTrash: (boardId: string) => void;
  restoreBoardFromTrash: (boardId: string) => void;
  permanentlyDeleteBoard: (boardId: string) => void;
  emptyTrash: () => void;
  purgeExpiredTrash: () => void;

  // Card actions
  addCard: (input: CreateCardInput) => string;
  updateCard: (cardId: string, patch: Partial<Omit<NoteCard, 'id' | 'boardId'>>) => void;
  moveCards: (updates: Array<{ id: string; x: number; y: number }>, recordHistory?: boolean) => void;
  commitHistorySnapshot: () => void;
  resizeCard: (cardId: string, width: number, height: number) => void;
  setCardsColor: (cardIds: string[], color: CardColor) => void;
  toggleTodoItem: (cardId: string, todoId: string) => void;
  addTodoItem: (cardId: string, text: string) => void;
  removeTodoItem: (cardId: string, todoId: string) => void;
  duplicateCard: (cardId: string) => string | null;
  deleteCards: (cardIds: string[]) => void;
  alignSelectedCards: (mode: 'left' | 'top') => void;

  // Thread actions
  addThread: (input: CreateThreadInput) => string | null;
  updateThread: (
    threadId: string,
    patch: Partial<
      Pick<
        ThreadConnection,
        | 'label'
        | 'description'
        | 'color'
        | 'direction'
        | 'layer'
        | 'labelPosition'
        | 'sourceCardId'
        | 'targetCardId'
      >
    >,
  ) => void;
  swapThreadDirection: (threadId: string) => void;
  deleteThread: (threadId: string) => void;
  connectSelectedCardsInSequence: () => void;

  // Selection actions
  selectCard: (cardId: string, additive?: boolean) => void;
  selectCards: (cardIds: string[]) => void;
  selectThread: (threadId: string) => void;
  clearSelection: () => void;

  // Viewport actions
  setViewport: (boardId: string, viewport: ViewportState) => void;
  zoomBy: (factor: number, centerX?: number, centerY?: number) => void;
  resetZoom: () => void;
  requestFitToScreen: () => void;
  focusCard: (cardId: string, containerWidth?: number, containerHeight?: number) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Preferences & storage
  setCanvasBackground: (bg: CanvasBackground) => void;
  toggleMinimap: () => void;
  setDefaultThreadColor: (color: ThreadColor) => void;
  setShowPinShadows: (show: boolean) => void;
  setDataDirectory: (path: string) => void;

  // Toasts
  pushToast: (title: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

function cloneBoardSnapshot(
  boardId: string,
  cards: NoteCard[],
  threads: ThreadConnection[],
): BoardSnapshot {
  return {
    boardId,
    cards: cards
      .filter((c) => c.boardId === boardId)
      .map((c) => ({
        ...c,
        todoItems: c.todoItems ? c.todoItems.map((t) => ({ ...t })) : undefined,
      })),
    threads: threads.filter((t) => t.boardId === boardId).map((t) => ({ ...t })),
  };
}

function pushUndoSnapshot(state: WorkspaceState): BoardSnapshot[] {
  const snapshot = cloneBoardSnapshot(state.activeBoardId, state.cards, state.threads);
  const next = [...state.undoStack, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function defaultCardExtraFields(type: CardType): Partial<NoteCard> {
  switch (type) {
    case 'image':
      return {
        imageUrl: '',
        imageCaption: '',
      };
    case 'todolist':
      return {
        todoItems: [],
      };
    case 'code':
      return {
        codeLanguage: '',
      };
    case 'doc':
    default:
      return {};
  }
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  boards: [],
  cards: [],
  threads: [],

  activeBoardId: '',
  sidebarCollapsed: false,
  settingsOpen: false,
  theme: readInitialTheme(),
  searchQuery: '',
  editingCardId: null,
  editingThreadId: null,

  selectedCardIds: [],
  selectedThreadId: null,

  viewports: {},
  fitRequestNonce: 0,

  undoStack: [],
  redoStack: [],

  canvasPreferences: {
    background: 'cork',
    showMinimap: true,
    defaultThreadColor: 'crimson',
    showPinShadows: true,
  },
  storageSettings: getInitialStorageSettings(),
  isWorkspaceLoaded: false,
  saveStatus: 'idle',
  storageError: null,

  toasts: [],

  setWorkspaceLoading: () =>
    set({
      isWorkspaceLoaded: false,
      saveStatus: 'idle',
      storageError: null,
    }),

  hydrateWorkspace: (snapshot) => {
    const purged = purgeExpiredTrashedBoards(snapshot.boards, snapshot.cards, snapshot.threads);
    const hadExpiredTrash = purged.boards.length !== snapshot.boards.length;

    const validActive = purged.boards.some(
      (b) => b.id === snapshot.activeBoardId && !b.isTrashed,
    )
      ? snapshot.activeBoardId
      : (purged.boards.find((b) => !b.isTrashed)?.id ?? '');

    set((state) => ({
      boards: purged.boards,
      cards: purged.cards,
      threads: purged.threads,
      viewports: snapshot.viewports,
      activeBoardId: validActive,
      canvasPreferences: snapshot.canvasPreferences
        ? { ...state.canvasPreferences, ...snapshot.canvasPreferences }
        : state.canvasPreferences,
      selectedCardIds: [],
      selectedThreadId: null,
      editingCardId: null,
      editingThreadId: null,
      searchQuery: '',
      undoStack: [],
      redoStack: [],
      isWorkspaceLoaded: true,
      saveStatus: 'saved',
      storageError: null,
    }));

    return hadExpiredTrash;
  },

  setSaveStatus: (saveStatus, error = null) =>
    set({
      saveStatus,
      storageError: error,
    }),

  openBoard: (boardId) =>
    set((state) => {
      const target = state.boards.find((b) => b.id === boardId && !b.isTrashed);
      if (!target) return state;
      return {
        activeBoardId: boardId,
        selectedCardIds: [],
        selectedThreadId: null,
        editingCardId: null,
        editingThreadId: null,
        searchQuery: '',
      };
    }),

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSettingsOpen: (open) => set({ settingsOpen: open }),

  setTheme: (theme) => {
    persistTheme(theme);
    set({ theme });
  },

  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      persistTheme(next);
      return { theme: next };
    }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  setEditingCardId: (cardId) =>
    set((state) => ({
      editingCardId: cardId,
      editingThreadId: cardId ? null : state.editingThreadId,
      selectedCardIds: cardId ? [cardId] : state.selectedCardIds,
      selectedThreadId: cardId ? null : state.selectedThreadId,
    })),

  setEditingThreadId: (threadId) =>
    set((state) => ({
      editingThreadId: threadId,
      editingCardId: threadId ? null : state.editingCardId,
      selectedThreadId: threadId,
      selectedCardIds: threadId ? [] : state.selectedCardIds,
    })),

  createBoard: (title) => {
    const id = createId('board');
    const now = new Date().toISOString();
    const boardTitle = title?.trim() || 'Untitled Corkboard';
    const newBoard: Board = {
      id,
      title: boardTitle,
      isTrashed: false,
      createdAt: now,
      updatedAt: now,
      accentColor: '#B91C1C',
    };
    set((state) => ({
      boards: [newBoard, ...state.boards],
      activeBoardId: id,
      selectedCardIds: [],
      selectedThreadId: null,
      editingCardId: null,
      editingThreadId: null,
      viewports: { ...state.viewports, [id]: { x: 80, y: 60, scale: 1 } },
    }));
    get().pushToast(`Created board "${boardTitle}"`, 'success');
    return id;
  },

  renameBoard: (boardId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    set((state) => ({
      boards: state.boards.map((b) =>
        b.id === boardId ? { ...b, title: trimmed, updatedAt: now } : b,
      ),
    }));
  },

  reorderBoards: (sourceBoardId, targetBoardId) => {
    if (sourceBoardId === targetBoardId) return;
    set((state) => {
      const active = state.boards.filter((b) => !b.isTrashed);
      const trashed = state.boards.filter((b) => b.isTrashed);
      const fromIndex = active.findIndex((b) => b.id === sourceBoardId);
      const toIndex = active.findIndex((b) => b.id === targetBoardId);
      if (fromIndex === -1 || toIndex === -1) return state;

      const reordered = [...active];
      const [moved] = reordered.splice(fromIndex, 1);
      if (!moved) return state;
      reordered.splice(toIndex, 0, moved);

      return { boards: [...reordered, ...trashed] };
    });
  },

  duplicateBoard: (boardId) => {
    const state = get();
    const source = state.boards.find((b) => b.id === boardId);
    if (!source) return null;
    const newBoardId = createId('board');
    const now = new Date().toISOString();
    const idMap = new Map<string, string>();

    const clonedCards = state.cards
      .filter((c) => c.boardId === boardId)
      .map((c) => {
        const nextCardId = createId('card');
        idMap.set(c.id, nextCardId);
        return {
          ...c,
          id: nextCardId,
          boardId: newBoardId,
          imageAsset: undefined,
          todoItems: c.todoItems
            ? c.todoItems.map((t) => ({ ...t, id: createId('todo') }))
            : undefined,
          createdAt: now,
          updatedAt: now,
        };
      });

    const clonedThreads = state.threads
      .filter((t) => t.boardId === boardId)
      .flatMap((t) => {
        const nextSource = idMap.get(t.sourceCardId);
        const nextTarget = idMap.get(t.targetCardId);
        if (!nextSource || !nextTarget) return [];
        return [
          {
            ...t,
            id: createId('thread'),
            boardId: newBoardId,
            sourceCardId: nextSource,
            targetCardId: nextTarget,
            createdAt: now,
            updatedAt: now,
          },
        ];
      });

    const clonedBoard: Board = {
      ...source,
      id: newBoardId,
      title: `${source.title} (Copy)`,
      isTrashed: false,
      trashedAt: undefined,
      createdAt: now,
      updatedAt: now,
    };

    set((prev) => {
      const sourceIndex = prev.boards.findIndex((b) => b.id === boardId);
      const nextBoards = [...prev.boards];
      if (sourceIndex >= 0) {
        nextBoards.splice(sourceIndex + 1, 0, clonedBoard);
      } else {
        nextBoards.unshift(clonedBoard);
      }
      return {
        boards: nextBoards,
        cards: [...prev.cards, ...clonedCards],
        threads: [...prev.threads, ...clonedThreads],
        activeBoardId: newBoardId,
        selectedCardIds: [],
        selectedThreadId: null,
        editingCardId: null,
        editingThreadId: null,
      };
    });
    get().pushToast(`Duplicated "${source.title}"`, 'success');
    return newBoardId;
  },

  moveBoardToTrash: (boardId) => {
    const now = new Date().toISOString();
    const state = get();
    const target = state.boards.find((b) => b.id === boardId);
    if (!target) return;

    const remainingActive = state.boards.filter((b) => !b.isTrashed && b.id !== boardId);
    const nextActiveBoardId =
      state.activeBoardId === boardId ? (remainingActive[0]?.id ?? '') : state.activeBoardId;

    set({
      boards: state.boards.map((b) =>
        b.id === boardId ? { ...b, isTrashed: true, trashedAt: now } : b,
      ),
      activeBoardId: nextActiveBoardId,
      selectedCardIds: [],
      selectedThreadId: null,
      editingCardId: null,
      editingThreadId: null,
    });
    get().pushToast(
      `Moved "${target.title}" to Trash (auto-deletes after ${TRASH_RETENTION_DAYS} days)`,
      'info',
    );
  },

  restoreBoardFromTrash: (boardId) => {
    const target = get().boards.find((b) => b.id === boardId);
    if (!target) return;
    set((state) => ({
      boards: state.boards.map((b) =>
        b.id === boardId ? { ...b, isTrashed: false, trashedAt: undefined } : b,
      ),
      activeBoardId: state.activeBoardId || boardId,
    }));
    get().pushToast(`Restored "${target.title}"`, 'success');
  },

  permanentlyDeleteBoard: (boardId) => {
    const target = get().boards.find((b) => b.id === boardId);
    if (!target) return;
    set((state) => ({
      boards: state.boards.filter((b) => b.id !== boardId),
      cards: state.cards.filter((c) => c.boardId !== boardId),
      threads: state.threads.filter((t) => t.boardId !== boardId),
    }));
    get().pushToast(`Permanently deleted "${target.title}"`, 'warning');
  },

  emptyTrash: () =>
    set((state) => {
      const trashedIds = new Set(state.boards.filter((b) => b.isTrashed).map((b) => b.id));
      if (trashedIds.size === 0) return state;
      return {
        boards: state.boards.filter((b) => !trashedIds.has(b.id)),
        cards: state.cards.filter((c) => !trashedIds.has(c.boardId)),
        threads: state.threads.filter((t) => !trashedIds.has(t.boardId)),
      };
    }),

  purgeExpiredTrash: () =>
    set((state) => purgeExpiredTrashedBoards(state.boards, state.cards, state.threads)),

  addCard: (input) => {
    const state = get();
    const boardId = state.activeBoardId;
    const meta = CARD_TYPE_META[input.type];
    const now = new Date().toISOString();
    const boardCards = state.cards.filter((c) => c.boardId === boardId);
    const vp = state.viewports[boardId] ?? { x: 0, y: 0, scale: 1 };

    const offset = (boardCards.length % 6) * 28;
    const fallbackX = Math.round((420 - vp.x) / vp.scale + offset);
    const fallbackY = Math.round((240 - vp.y) / vp.scale + offset);

    const newCard: NoteCard = {
      id: createId('card'),
      boardId,
      type: input.type,
      title: input.title ?? '',
      content: input.content ?? '',
      x: input.x ?? fallbackX,
      y: input.y ?? fallbackY,
      width: input.width ?? meta.defaultWidth,
      height: input.height ?? meta.defaultHeight,
      color: input.color ?? meta.defaultColor,
      createdAt: now,
      updatedAt: now,
      ...defaultCardExtraFields(input.type),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.imageCaption !== undefined ? { imageCaption: input.imageCaption } : {}),
      ...(input.documentName !== undefined ? { documentName: input.documentName } : {}),
      ...(input.documentFormat !== undefined ? { documentFormat: input.documentFormat } : {}),
      ...(input.documentSize !== undefined ? { documentSize: input.documentSize } : {}),
      ...(input.todoItems !== undefined ? { todoItems: input.todoItems } : {}),
      ...(input.codeLanguage !== undefined ? { codeLanguage: input.codeLanguage } : {}),
    };

    set((prev) => ({
      undoStack: pushUndoSnapshot(prev),
      redoStack: [],
      cards: [...prev.cards, newCard],
      boards: prev.boards.map((b) => (b.id === boardId ? { ...b, updatedAt: now } : b)),
      selectedCardIds: [newCard.id],
      selectedThreadId: null,
      editingCardId: newCard.id,
    }));

    return newCard.id;
  },

  updateCard: (cardId, patch) => {
    const now = new Date().toISOString();
    set((state) => ({
      cards: state.cards.map((c) => {
        if (c.id !== cardId) return c;
        const imageChanged =
          patch.imageUrl !== undefined &&
          patch.imageUrl !== c.imageUrl &&
          patch.imageAsset === undefined;
        return {
          ...c,
          ...patch,
          ...(imageChanged ? { imageAsset: undefined } : {}),
          updatedAt: now,
        };
      }),
      boards: state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, updatedAt: now } : b,
      ),
    }));
  },

  commitHistorySnapshot: () =>
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
    })),

  moveCards: (updates, recordHistory = false) => {
    if (updates.length === 0) return;
    const updateMap = new Map(updates.map((u) => [u.id, u]));
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: recordHistory ? pushUndoSnapshot(state) : state.undoStack,
      redoStack: recordHistory ? [] : state.redoStack,
      cards: state.cards.map((c) => {
        const next = updateMap.get(c.id);
        if (!next) return c;
        return { ...c, x: Math.round(next.x), y: Math.round(next.y), updatedAt: now };
      }),
    }));
  },

  resizeCard: (cardId, width, height) => {
    const nextWidth = Math.max(MIN_CARD_WIDTH, Math.round(width));
    const nextHeight = Math.max(MIN_CARD_HEIGHT, Math.round(height));
    const now = new Date().toISOString();
    set((state) => ({
      cards: state.cards.map((c) =>
        c.id === cardId ? { ...c, width: nextWidth, height: nextHeight, updatedAt: now } : c,
      ),
    }));
  },

  setCardsColor: (cardIds, color) => {
    if (cardIds.length === 0) return;
    const idSet = new Set(cardIds);
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      cards: state.cards.map((c) => (idSet.has(c.id) ? { ...c, color, updatedAt: now } : c)),
    }));
  },

  toggleTodoItem: (cardId, todoId) => {
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      cards: state.cards.map((c) => {
        if (c.id !== cardId) return c;
        const items = c.todoItems ?? [];
        return {
          ...c,
          todoItems: items.map((item) =>
            item.id === todoId ? { ...item, done: !item.done } : item,
          ),
          updatedAt: now,
        };
      }),
    }));
  },

  addTodoItem: (cardId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      cards: state.cards.map((c) => {
        if (c.id !== cardId) return c;
        const items = c.todoItems ?? [];
        return {
          ...c,
          todoItems: [...items, { id: createId('todo'), text: trimmed, done: false }],
          updatedAt: now,
        };
      }),
    }));
  },

  removeTodoItem: (cardId, todoId) => {
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      cards: state.cards.map((c) => {
        if (c.id !== cardId) return c;
        const items = c.todoItems ?? [];
        return {
          ...c,
          todoItems: items.filter((item) => item.id !== todoId),
          updatedAt: now,
        };
      }),
    }));
  },

  duplicateCard: (cardId) => {
    const state = get();
    const source = state.cards.find((c) => c.id === cardId);
    if (!source) return null;
    const now = new Date().toISOString();
    const copy: NoteCard = {
      ...source,
      id: createId('card'),
      title: source.title.trim() ? `${source.title} (Copy)` : '',
      x: source.x + 36,
      y: source.y + 36,
      imageAsset: undefined,
      todoItems: source.todoItems?.map((t) => ({ ...t, id: createId('todo') })),
      createdAt: now,
      updatedAt: now,
    };
    set((prev) => ({
      undoStack: pushUndoSnapshot(prev),
      redoStack: [],
      cards: [...prev.cards, copy],
      selectedCardIds: [copy.id],
      selectedThreadId: null,
      editingCardId: copy.id,
    }));
    return copy.id;
  },

  deleteCards: (cardIds) => {
    if (cardIds.length === 0) return;
    const idSet = new Set(cardIds);
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      cards: state.cards.filter((c) => !idSet.has(c.id)),
      threads: state.threads.filter(
        (t) => !idSet.has(t.sourceCardId) && !idSet.has(t.targetCardId),
      ),
      selectedCardIds: state.selectedCardIds.filter((id) => !idSet.has(id)),
      editingCardId:
        state.editingCardId && idSet.has(state.editingCardId) ? null : state.editingCardId,
      boards: state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, updatedAt: now } : b,
      ),
    }));
  },

  alignSelectedCards: (mode) => {
    const state = get();
    const selected = state.cards.filter(
      (c) => c.boardId === state.activeBoardId && state.selectedCardIds.includes(c.id),
    );
    if (selected.length < 2) return;

    const updates: Array<{ id: string; x: number; y: number }> = [];
    if (mode === 'left') {
      const minX = Math.min(...selected.map((c) => c.x));
      for (const card of selected) {
        updates.push({ id: card.id, x: minX, y: card.y });
      }
    } else if (mode === 'top') {
      const minY = Math.min(...selected.map((c) => c.y));
      for (const card of selected) {
        updates.push({ id: card.id, x: card.x, y: minY });
      }
    }

    get().moveCards(updates, true);
  },

  addThread: (input) => {
    const state = get();
    if (input.sourceCardId === input.targetCardId) return null;

    const existing = state.threads.find(
      (t) =>
        t.boardId === state.activeBoardId &&
        ((t.sourceCardId === input.sourceCardId && t.targetCardId === input.targetCardId) ||
          (t.sourceCardId === input.targetCardId && t.targetCardId === input.sourceCardId)),
    );
    if (existing) {
      set({
        selectedThreadId: existing.id,
        editingThreadId: existing.id,
        selectedCardIds: [],
        editingCardId: null,
      });
      get().pushToast('A thread already connects these cards — opened thread editor.', 'info');
      return existing.id;
    }

    const now = new Date().toISOString();
    const newThread: ThreadConnection = {
      id: createId('thread'),
      boardId: state.activeBoardId,
      sourceCardId: input.sourceCardId,
      targetCardId: input.targetCardId,
      color: input.color ?? state.canvasPreferences.defaultThreadColor,
      label: input.label ?? '',
      description: input.description ?? '',
      direction: input.direction ?? 'forward',
      layer: input.layer ?? 'behind',
      labelPosition: input.labelPosition ?? 0.5,
      createdAt: now,
      updatedAt: now,
    };

    set((prev) => ({
      undoStack: pushUndoSnapshot(prev),
      redoStack: [],
      threads: [...prev.threads, newThread],
      selectedThreadId: newThread.id,
      editingThreadId: newThread.id,
      selectedCardIds: [],
      editingCardId: null,
      boards: prev.boards.map((b) =>
        b.id === prev.activeBoardId ? { ...b, updatedAt: now } : b,
      ),
    }));

    return newThread.id;
  },

  updateThread: (threadId, patch) => {
    const now = new Date().toISOString();
    set((state) => ({
      threads: state.threads.map((t) =>
        t.id === threadId ? { ...t, ...patch, updatedAt: now } : t,
      ),
    }));
  },

  swapThreadDirection: (threadId) => {
    const now = new Date().toISOString();
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      threads: state.threads.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          sourceCardId: t.targetCardId,
          targetCardId: t.sourceCardId,
          labelPosition: Number((1 - t.labelPosition).toFixed(2)),
          updatedAt: now,
        };
      }),
    }));
  },

  deleteThread: (threadId) => {
    set((state) => ({
      undoStack: pushUndoSnapshot(state),
      redoStack: [],
      threads: state.threads.filter((t) => t.id !== threadId),
      selectedThreadId: state.selectedThreadId === threadId ? null : state.selectedThreadId,
      editingThreadId: state.editingThreadId === threadId ? null : state.editingThreadId,
    }));
  },

  connectSelectedCardsInSequence: () => {
    const state = get();
    const selected = state.cards
      .filter((c) => c.boardId === state.activeBoardId && state.selectedCardIds.includes(c.id))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    if (selected.length < 2) return;

    for (let i = 0; i < selected.length - 1; i += 1) {
      const source = selected[i];
      const target = selected[i + 1];
      if (source && target) {
        get().addThread({ sourceCardId: source.id, targetCardId: target.id });
      }
    }
    set({ editingThreadId: null });
  },

  selectCard: (cardId, additive = false) =>
    set((state) => {
      if (additive) {
        const exists = state.selectedCardIds.includes(cardId);
        const nextIds = exists
          ? state.selectedCardIds.filter((id) => id !== cardId)
          : [...state.selectedCardIds, cardId];
        return {
          selectedCardIds: nextIds,
          selectedThreadId: null,
        };
      }
      return {
        selectedCardIds: [cardId],
        selectedThreadId: null,
      };
    }),

  selectCards: (cardIds) =>
    set({
      selectedCardIds: cardIds,
      selectedThreadId: null,
    }),

  selectThread: (threadId) =>
    set({
      selectedThreadId: threadId,
      editingThreadId: threadId,
      selectedCardIds: [],
      editingCardId: null,
    }),

  clearSelection: () =>
    set({
      selectedCardIds: [],
      selectedThreadId: null,
    }),

  setViewport: (boardId, viewport) =>
    set((state) => ({
      viewports: {
        ...state.viewports,
        [boardId]: {
          x: viewport.x,
          y: viewport.y,
          scale: clampZoom(viewport.scale),
        },
      },
    })),

  zoomBy: (factor, centerX, centerY) =>
    set((state) => {
      const boardId = state.activeBoardId;
      const current = state.viewports[boardId] ?? { x: 0, y: 0, scale: 1 };
      const nextScale = clampZoom(current.scale * factor);
      if (centerX !== undefined && centerY !== undefined) {
        const worldX = (centerX - current.x) / current.scale;
        const worldY = (centerY - current.y) / current.scale;
        return {
          viewports: {
            ...state.viewports,
            [boardId]: {
              scale: nextScale,
              x: centerX - worldX * nextScale,
              y: centerY - worldY * nextScale,
            },
          },
        };
      }
      return {
        viewports: {
          ...state.viewports,
          [boardId]: { ...current, scale: nextScale },
        },
      };
    }),

  resetZoom: () =>
    set((state) => {
      const boardId = state.activeBoardId;
      const current = state.viewports[boardId] ?? { x: 0, y: 0, scale: 1 };
      return {
        viewports: {
          ...state.viewports,
          [boardId]: { ...current, scale: 1 },
        },
      };
    }),

  requestFitToScreen: () => set((state) => ({ fitRequestNonce: state.fitRequestNonce + 1 })),

  focusCard: (cardId, containerWidth = 1080, containerHeight = 680) =>
    set((state) => {
      const card = state.cards.find((c) => c.id === cardId);
      if (!card) return state;
      const scale = Math.max(0.95, state.viewports[card.boardId]?.scale ?? 1);
      const cx = card.x + card.width / 2;
      const cy = card.y + card.height / 2;
      return {
        activeBoardId: card.boardId,
        selectedCardIds: [card.id],
        selectedThreadId: null,
        viewports: {
          ...state.viewports,
          [card.boardId]: {
            scale,
            x: containerWidth / 2 - cx * scale,
            y: containerHeight / 2 - cy * scale,
          },
        },
      };
    }),

  undo: () =>
    set((state) => {
      if (state.undoStack.length === 0) return state;
      const snapshot = state.undoStack[state.undoStack.length - 1];
      if (!snapshot) return state;

      const currentSnapshot = cloneBoardSnapshot(snapshot.boardId, state.cards, state.threads);
      const otherCards = state.cards.filter((c) => c.boardId !== snapshot.boardId);
      const otherThreads = state.threads.filter((t) => t.boardId !== snapshot.boardId);

      return {
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [...state.redoStack, currentSnapshot],
        cards: [...otherCards, ...snapshot.cards],
        threads: [...otherThreads, ...snapshot.threads],
        selectedCardIds: [],
        selectedThreadId: null,
        editingCardId: null,
        editingThreadId: null,
      };
    }),

  redo: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const snapshot = state.redoStack[state.redoStack.length - 1];
      if (!snapshot) return state;

      const currentSnapshot = cloneBoardSnapshot(snapshot.boardId, state.cards, state.threads);
      const otherCards = state.cards.filter((c) => c.boardId !== snapshot.boardId);
      const otherThreads = state.threads.filter((t) => t.boardId !== snapshot.boardId);

      return {
        redoStack: state.redoStack.slice(0, -1),
        undoStack: [...state.undoStack, currentSnapshot],
        cards: [...otherCards, ...snapshot.cards],
        threads: [...otherThreads, ...snapshot.threads],
        selectedCardIds: [],
        selectedThreadId: null,
        editingCardId: null,
        editingThreadId: null,
      };
    }),

  setCanvasBackground: (background) =>
    set((state) => ({
      canvasPreferences: { ...state.canvasPreferences, background },
    })),

  toggleMinimap: () =>
    set((state) => ({
      canvasPreferences: {
        ...state.canvasPreferences,
        showMinimap: !state.canvasPreferences.showMinimap,
      },
    })),

  setDefaultThreadColor: (defaultThreadColor) =>
    set((state) => ({
      canvasPreferences: { ...state.canvasPreferences, defaultThreadColor },
    })),

  setShowPinShadows: (showPinShadows) =>
    set((state) => ({
      canvasPreferences: { ...state.canvasPreferences, showPinShadows },
    })),

  setDataDirectory: (dataDirectory) =>
    set((state) => ({
      storageSettings: {
        ...state.storageSettings,
        dataDirectory,
      },
    })),

  pushToast: (title, tone = 'info') => {
    const id = createId('toast');
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, title, tone }],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
