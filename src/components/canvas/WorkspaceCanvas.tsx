import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layer, Rect, Stage } from 'react-konva';
import { type KonvaEventObject } from 'konva/lib/Node';
import { type Stage as KonvaStage } from 'konva/lib/Stage';

import { CanvasControls } from '@/components/canvas/CanvasControls';
import { Minimap } from '@/components/canvas/Minimap';
import { KonvaNoteCard } from '@/components/cards/KonvaNoteCard';
import {
  DocumentIcon,
  ImageIcon,
  PinIcon,
  ThreadConnectIcon,
  TrashIcon,
} from '@/components/common/Icons';
import { KonvaDraftThread } from '@/components/threads/KonvaDraftThread';
import { KonvaThreadLine } from '@/components/threads/KonvaThreadLine';
import { useContainerSize } from '@/hooks/useContainerSize';
import { useCorkTexture } from '@/hooks/useCorkTexture';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import { type ConnectionDraft, type MarqueeRect } from '@/types';
import { CARD_COLOR_LIST, getCardDisplayTitle } from '@/utils/cardStyles';
import {
  clampZoom,
  computeFitViewport,
  doesCardIntersectRect,
  isPointInsideCard,
  normalizeMarqueeRect,
  screenToWorld,
} from '@/utils/geometry';

const IMAGE_NOTE_HOVER_DELAY_MS = 2000;
const HOVER_STILL_THRESHOLD_PX = 3;

interface ImageNotePreviewState {
  cardId: string;
  x: number;
  y: number;
}

export function WorkspaceCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<KonvaStage | null>(null);
  const { width, height } = useContainerSize(containerRef);

  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const allCards = useWorkspaceStore((s) => s.cards);
  const allThreads = useWorkspaceStore((s) => s.threads);
  const selectedCardIds = useWorkspaceStore((s) => s.selectedCardIds);
  const selectedThreadId = useWorkspaceStore((s) => s.selectedThreadId);
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const viewports = useWorkspaceStore((s) => s.viewports);
  const fitRequestNonce = useWorkspaceStore((s) => s.fitRequestNonce);
  const canvasPreferences = useWorkspaceStore((s) => s.canvasPreferences);
  const theme = useWorkspaceStore((s) => s.theme);

  const selectCard = useWorkspaceStore((s) => s.selectCard);
  const selectCards = useWorkspaceStore((s) => s.selectCards);
  const selectThread = useWorkspaceStore((s) => s.selectThread);
  const clearSelection = useWorkspaceStore((s) => s.clearSelection);
  const setViewport = useWorkspaceStore((s) => s.setViewport);
  const zoomBy = useWorkspaceStore((s) => s.zoomBy);
  const resetZoom = useWorkspaceStore((s) => s.resetZoom);
  const moveCards = useWorkspaceStore((s) => s.moveCards);
  const commitHistorySnapshot = useWorkspaceStore((s) => s.commitHistorySnapshot);
  const resizeCard = useWorkspaceStore((s) => s.resizeCard);
  const setCardsColor = useWorkspaceStore((s) => s.setCardsColor);
  const alignSelectedCards = useWorkspaceStore((s) => s.alignSelectedCards);
  const connectSelectedCardsInSequence = useWorkspaceStore(
    (s) => s.connectSelectedCardsInSequence,
  );
  const deleteCards = useWorkspaceStore((s) => s.deleteCards);
  const addThread = useWorkspaceStore((s) => s.addThread);
  const updateThread = useWorkspaceStore((s) => s.updateThread);
  const addCard = useWorkspaceStore((s) => s.addCard);
  const setEditingCardId = useWorkspaceStore((s) => s.setEditingCardId);
  const toggleTodoItem = useWorkspaceStore((s) => s.toggleTodoItem);

  const boardCards = useMemo(
    () => allCards.filter((c) => c.boardId === activeBoardId),
    [allCards, activeBoardId],
  );
  const boardThreads = useMemo(
    () => allThreads.filter((t) => t.boardId === activeBoardId),
    [allThreads, activeBoardId],
  );
  const behindThreads = useMemo(
    () => boardThreads.filter((t) => t.layer !== 'front'),
    [boardThreads],
  );
  const frontThreads = useMemo(
    () => boardThreads.filter((t) => t.layer === 'front'),
    [boardThreads],
  );

  const cardMap = useMemo(() => new Map(boardCards.map((c) => [c.id, c])), [boardCards]);
  const selectedSet = useMemo(() => new Set(selectedCardIds), [selectedCardIds]);

  const viewport = useMemo(
    () => viewports[activeBoardId] ?? { x: 40, y: 30, scale: 1 },
    [activeBoardId, viewports],
  );

  const corkTexture = useCorkTexture(canvasPreferences.background, theme);

  const [spacePanActive, setSpacePanActive] = useState(false);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);

  // 2-second stationary hover note preview (ONLY for Image cards)
  const [imageNotePreview, setImageNotePreview] = useState<ImageNotePreviewState | null>(null);
  const imageHoverTimerRef = useRef<number | null>(null);
  const imageHoverAnchorRef = useRef<{
    cardId: string;
    clientX: number;
    clientY: number;
  } | null>(null);

  const clearImageHoverPreview = useCallback(() => {
    if (imageHoverTimerRef.current !== null) {
      window.clearTimeout(imageHoverTimerRef.current);
      imageHoverTimerRef.current = null;
    }
    imageHoverAnchorRef.current = null;
    setImageNotePreview(null);
  }, []);

  const handleImageHoverMove = useCallback(
    (cardId: string, clientX: number, clientY: number) => {
      const prev = imageHoverAnchorRef.current;
      // Ignore tiny sub-3px micro-jitter once timer is already running for this card
      if (
        prev &&
        prev.cardId === cardId &&
        Math.hypot(clientX - prev.clientX, clientY - prev.clientY) <= HOVER_STILL_THRESHOLD_PX
      ) {
        return;
      }

      if (imageHoverTimerRef.current !== null) {
        window.clearTimeout(imageHoverTimerRef.current);
      }

      setImageNotePreview(null);
      imageHoverAnchorRef.current = { cardId, clientX, clientY };

      imageHoverTimerRef.current = window.setTimeout(() => {
        const container = containerRef.current;
        const anchor = imageHoverAnchorRef.current;
        if (!container || !anchor || anchor.cardId !== cardId) return;

        const rect = container.getBoundingClientRect();
        const localX = anchor.clientX - rect.left;
        const localY = anchor.clientY - rect.top;

        // Clamp floating preview nicely within canvas bounds
        const popupW = 280;
        const popupH = 160;
        const clampedX = Math.min(Math.max(12, localX + 14), Math.max(12, rect.width - popupW - 12));
        const clampedY = Math.min(Math.max(12, localY + 14), Math.max(12, rect.height - popupH - 12));

        setImageNotePreview({ cardId, x: clampedX, y: clampedY });
        imageHoverTimerRef.current = null;
      }, IMAGE_NOTE_HOVER_DELAY_MS);
    },
    [],
  );

  const handleImageHoverEnd = useCallback(
    (cardId: string) => {
      if (imageHoverAnchorRef.current?.cardId === cardId || imageNotePreview?.cardId === cardId) {
        clearImageHoverPreview();
      }
    },
    [clearImageHoverPreview, imageNotePreview?.cardId],
  );

  useEffect(() => {
    return () => {
      if (imageHoverTimerRef.current !== null) {
        window.clearTimeout(imageHoverTimerRef.current);
      }
    };
  }, []);

  const panOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    vpX: number;
    vpY: number;
  } | null>(null);

  const touchGestureRef = useRef<{
    centerX: number;
    centerY: number;
    distance: number;
  } | null>(null);

  const dragAnchorRef = useRef<{
    leaderId: string;
    leaderStartX: number;
    leaderStartY: number;
    otherStarts: Array<{ id: string; x: number; y: number }>;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable)
        ) {
          return;
        }
        setSpacePanActive(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePanActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const lastFitNonceRef = useRef(0);
  useEffect(() => {
    if (fitRequestNonce > lastFitNonceRef.current && width > 0 && height > 0) {
      lastFitNonceRef.current = fitRequestNonce;
      const fitted = computeFitViewport(boardCards, width, height);
      setViewport(activeBoardId, fitted);
    }
  }, [activeBoardId, boardCards, fitRequestNonce, height, setViewport, width]);

  const initialAutoFittedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (
      width > 100 &&
      height > 100 &&
      boardCards.length > 0 &&
      !initialAutoFittedRef.current.has(activeBoardId)
    ) {
      initialAutoFittedRef.current.add(activeBoardId);
      const fitted = computeFitViewport(boardCards, width, height, 72);
      setViewport(activeBoardId, fitted);
    }
  }, [activeBoardId, boardCards, height, setViewport, width]);

  const searchMatchIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matches = new Set<string>();
    for (const card of boardCards) {
      if (card.title.toLowerCase().includes(q) || card.content.toLowerCase().includes(q)) {
        matches.add(card.id);
      }
    }
    return matches;
  }, [boardCards, searchQuery]);

  // Prevent WebView2 / browser page-level pinch zoom anywhere in the window so
  // 2-finger touchpad pinch only ever zooms the corkboard canvas (never UI chrome).
  useEffect(() => {
    const preventBrowserPinch = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
      }
    };
    window.addEventListener('wheel', preventBrowserPinch, { passive: false, capture: true });
    return () =>
      window.removeEventListener('wheel', preventBrowserPinch, { capture: true });
  }, []);

  // Native non-passive wheel listener on the canvas container for responsive 60-120Hz
  // 2-finger touchpad pan and 2-finger touchpad pinch-to-zoom (no listener rebind on viewport change).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleNativeWheel = (event: WheelEvent) => {
      event.preventDefault();
      clearImageHoverPreview();

      const deltaMultiplier = event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? 400 : 1;
      const deltaX = event.deltaX * deltaMultiplier;
      const deltaY = event.deltaY * deltaMultiplier;

      const state = useWorkspaceStore.getState();
      const boardId = state.activeBoardId;
      const currentViewport = state.viewports[boardId] ?? { x: 40, y: 30, scale: 1 };

      // 2-finger touchpad pinch (WebView2/Chromium synthesizes wheel with ctrlKey=true)
      // or Ctrl + Mouse Wheel -> Zoom centered on cursor
      if (event.ctrlKey || event.metaKey) {
        if (deltaY === 0) return;

        const rect = container.getBoundingClientRect();
        const pointer = {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        };

        const isDiscreteMouseWheel =
          event.deltaMode !== 0 || (Math.abs(deltaY) >= 80 && Number.isInteger(deltaY));
        const sensitivity = isDiscreteMouseWheel ? 0.0022 : 0.012;
        const clampedDelta = Math.max(-120, Math.min(120, deltaY));
        const zoomFactor = Math.exp(-clampedDelta * sensitivity);
        const nextScale = clampZoom(currentViewport.scale * zoomFactor);

        const worldPoint = screenToWorld(pointer, currentViewport);
        const nextX = pointer.x - worldPoint.x * nextScale;
        const nextY = pointer.y - worldPoint.y * nextScale;

        state.setViewport(boardId, { x: nextX, y: nextY, scale: nextScale });
        return;
      }

      if (deltaX === 0 && deltaY === 0) return;

      // 2-finger touchpad swipe/scroll -> Smooth 2D Pan
      state.setViewport(boardId, {
        x: currentViewport.x - deltaX,
        y: currentViewport.y - deltaY,
        scale: currentViewport.scale,
      });
    };

    container.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleNativeWheel);
  }, [clearImageHoverPreview]);

  // Native 2-finger touchscreen pan + pinch-to-zoom fallback
  const handleStageTouchMove = useCallback(
    (e: KonvaEventObject<TouchEvent>) => {
      const touches = e.evt.touches;
      if (touches.length !== 2) {
        touchGestureRef.current = null;
        return;
      }

      const t1 = touches[0];
      const t2 = touches[1];
      if (!t1 || !t2) return;

      e.evt.preventDefault();
      clearImageHoverPreview();

      const container = containerRef.current;
      const rect = container?.getBoundingClientRect();
      const offsetX = rect?.left ?? 0;
      const offsetY = rect?.top ?? 0;

      const centerX = (t1.clientX + t2.clientX) / 2 - offsetX;
      const centerY = (t1.clientY + t2.clientY) / 2 - offsetY;
      const distance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

      const prev = touchGestureRef.current;
      if (prev && prev.distance > 0) {
        const state = useWorkspaceStore.getState();
        const boardId = state.activeBoardId;
        const currentViewport = state.viewports[boardId] ?? { x: 40, y: 30, scale: 1 };

        const scaleRatio = distance / prev.distance;
        const nextScale = clampZoom(currentViewport.scale * scaleRatio);
        const worldAtPrevCenter = screenToWorld(
          { x: prev.centerX, y: prev.centerY },
          currentViewport,
        );
        const nextX = centerX - worldAtPrevCenter.x * nextScale;
        const nextY = centerY - worldAtPrevCenter.y * nextScale;

        state.setViewport(boardId, { x: nextX, y: nextY, scale: nextScale });
      }

      touchGestureRef.current = { centerX, centerY, distance };
    },
    [clearImageHoverPreview],
  );

  const handleStageTouchEnd = useCallback(() => {
    touchGestureRef.current = null;
  }, []);

  const handleStageMouseDown = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      clearImageHoverPreview();
      const stage = stageRef.current;
      if (!stage) return;
      const clickedEmptyBackground = e.target === stage || e.target.name() === 'corkboard-bg';
      if (!clickedEmptyBackground) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      if (e.evt.button === 1 || spacePanActive) {
        panOriginRef.current = {
          pointerX: pointer.x,
          pointerY: pointer.y,
          vpX: viewport.x,
          vpY: viewport.y,
        };
        return;
      }

      if (e.evt.shiftKey) {
        const worldPt = screenToWorld(pointer, viewport);
        setMarquee({
          startX: worldPt.x,
          startY: worldPt.y,
          currentX: worldPt.x,
          currentY: worldPt.y,
        });
        return;
      }

      clearSelection();
      panOriginRef.current = {
        pointerX: pointer.x,
        pointerY: pointer.y,
        vpX: viewport.x,
        vpY: viewport.y,
      };
    },
    [clearImageHoverPreview, clearSelection, spacePanActive, viewport],
  );

  const handleStageMouseMove = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    if (panOriginRef.current) {
      const dx = pointer.x - panOriginRef.current.pointerX;
      const dy = pointer.y - panOriginRef.current.pointerY;
      setViewport(activeBoardId, {
        x: panOriginRef.current.vpX + dx,
        y: panOriginRef.current.vpY + dy,
        scale: viewport.scale,
      });
      return;
    }

    if (marquee) {
      const worldPt = screenToWorld(pointer, viewport);
      setMarquee((prev) => (prev ? { ...prev, currentX: worldPt.x, currentY: worldPt.y } : null));
      return;
    }

    if (connectionDraft) {
      const worldPt = screenToWorld(pointer, viewport);
      const hovered = boardCards.find(
        (card) =>
          card.id !== connectionDraft.sourceCardId && isPointInsideCard(worldPt, card, 14),
      );
      setConnectionDraft((prev) =>
        prev
          ? {
              ...prev,
              currentX: worldPt.x,
              currentY: worldPt.y,
              hoveredTargetCardId: hovered?.id ?? null,
            }
          : null,
      );
    }
  }, [activeBoardId, boardCards, connectionDraft, marquee, setViewport, viewport]);

  const handleStageMouseUp = useCallback(() => {
    if (panOriginRef.current) {
      panOriginRef.current = null;
    }

    if (marquee) {
      const rect = normalizeMarqueeRect(marquee);
      if (rect.width > 8 && rect.height > 8) {
        const hitIds = boardCards
          .filter((card) => doesCardIntersectRect(card, rect))
          .map((card) => card.id);
        selectCards(hitIds);
      }
      setMarquee(null);
    }

    if (connectionDraft) {
      if (connectionDraft.hoveredTargetCardId) {
        addThread({
          sourceCardId: connectionDraft.sourceCardId,
          targetCardId: connectionDraft.hoveredTargetCardId,
        });
      }
      setConnectionDraft(null);
    }
  }, [addThread, boardCards, connectionDraft, marquee, selectCards]);

  const handleDragStartCard = useCallback(
    (cardId: string) => {
      clearImageHoverPreview();
      commitHistorySnapshot();
      const card = cardMap.get(cardId);
      if (!card) return;

      const isAlreadySelected = selectedSet.has(cardId);
      if (!isAlreadySelected) {
        selectCard(cardId, false);
        dragAnchorRef.current = {
          leaderId: cardId,
          leaderStartX: card.x,
          leaderStartY: card.y,
          otherStarts: [],
        };
      } else {
        const otherStarts = boardCards
          .filter((c) => selectedSet.has(c.id) && c.id !== cardId)
          .map((c) => ({ id: c.id, x: c.x, y: c.y }));
        dragAnchorRef.current = {
          leaderId: cardId,
          leaderStartX: card.x,
          leaderStartY: card.y,
          otherStarts,
        };
      }
    },
    [boardCards, cardMap, clearImageHoverPreview, commitHistorySnapshot, selectCard, selectedSet],
  );

  const handleDragMoveCard = useCallback(
    (cardId: string, x: number, y: number) => {
      const anchor = dragAnchorRef.current;
      if (anchor && anchor.leaderId === cardId && anchor.otherStarts.length > 0) {
        const dx = x - anchor.leaderStartX;
        const dy = y - anchor.leaderStartY;
        moveCards(
          [
            { id: cardId, x, y },
            ...anchor.otherStarts.map((item) => ({
              id: item.id,
              x: item.x + dx,
              y: item.y + dy,
            })),
          ],
          false,
        );
      } else {
        moveCards([{ id: cardId, x, y }], false);
      }
    },
    [moveCards],
  );

  const handleDragEndCard = useCallback(
    (cardId: string, x: number, y: number) => {
      handleDragMoveCard(cardId, x, y);
      dragAnchorRef.current = null;
    },
    [handleDragMoveCard],
  );

  const handleStartConnectDrag = useCallback(
    (sourceCardId: string) => {
      clearImageHoverPreview();
      const stage = stageRef.current;
      const pointer = stage?.getPointerPosition();
      const source = cardMap.get(sourceCardId);
      if (!source) return;
      const worldPt = pointer
        ? screenToWorld(pointer, viewport)
        : { x: source.x + source.width / 2, y: source.y + 14 };
      setConnectionDraft({
        sourceCardId,
        currentX: worldPt.x,
        currentY: worldPt.y,
        hoveredTargetCardId: null,
      });
    },
    [cardMap, clearImageHoverPreview, viewport],
  );

  const handleMoveThreadLabel = useCallback(
    (threadId: string, nextPosition: number) => {
      updateThread(threadId, { labelPosition: nextPosition });
    },
    [updateThread],
  );

  const handleFitToScreen = useCallback(() => {
    if (width <= 0 || height <= 0) return;
    const fitted = computeFitViewport(boardCards, width, height);
    setViewport(activeBoardId, fitted);
  }, [activeBoardId, boardCards, height, setViewport, width]);

  const bgWorldRect = useMemo(() => {
    const pad = 400;
    const w = width > 0 ? width / viewport.scale : 1600;
    const h = height > 0 ? height / viewport.scale : 1000;
    return {
      x: -viewport.x / viewport.scale - pad,
      y: -viewport.y / viewport.scale - pad,
      width: w + pad * 2,
      height: h + pad * 2,
    };
  }, [height, viewport.scale, viewport.x, viewport.y, width]);

  const draftSourceCard = connectionDraft
    ? (cardMap.get(connectionDraft.sourceCardId) ?? null)
    : null;
  const draftTargetCard = connectionDraft?.hoveredTargetCardId
    ? (cardMap.get(connectionDraft.hoveredTargetCardId) ?? null)
    : null;

  const normalizedMarquee = marquee ? normalizeMarqueeRect(marquee) : null;

  const previewedImageCard =
    imageNotePreview ? (cardMap.get(imageNotePreview.cardId) ?? null) : null;

  const renderThreadNode = (thread: (typeof boardThreads)[number]) => {
    const sourceCard = cardMap.get(thread.sourceCardId);
    const targetCard = cardMap.get(thread.targetCardId);
    if (!sourceCard || !targetCard) return null;
    return (
      <KonvaThreadLine
        key={thread.id}
        thread={thread}
        sourceCard={sourceCard}
        targetCard={targetCard}
        isSelected={selectedThreadId === thread.id}
        showShadows={canvasPreferences.showPinShadows}
        onSelect={selectThread}
        onStartMoveLabel={commitHistorySnapshot}
        onMoveLabel={handleMoveThreadLabel}
      />
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full flex-1 touch-none overflow-hidden bg-[#d9c09d] dark:bg-[#382c22] ${
        spacePanActive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      }`}
    >
      {/* Floating Multi-Selection Action Bar */}
      {selectedCardIds.length > 1 && (
        <div className="pointer-events-auto absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-stone-300/90 bg-[#fdfcf9]/95 px-3 py-1.5 text-xs shadow-lg backdrop-blur-xs dark:border-stone-700 dark:bg-[#1d1b19]/95">
          <span className="font-semibold text-stone-800 dark:text-stone-100">
            {selectedCardIds.length} selected
          </span>
          <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
          <div className="flex items-center gap-1">
            {CARD_COLOR_LIST.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setCardsColor(selectedCardIds, swatch.id)}
                title={`Color: ${swatch.label}`}
                className="h-4 w-4 rounded-full border border-stone-300 transition-transform hover:scale-110 dark:border-stone-600"
                style={{ backgroundColor: swatch.surface }}
              />
            ))}
          </div>
          <div className="h-4 w-px bg-stone-200 dark:bg-stone-700" />
          <button
            type="button"
            onClick={() => alignSelectedCards('left')}
            className="rounded px-1.5 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Align Left
          </button>
          <button
            type="button"
            onClick={() => alignSelectedCards('top')}
            className="rounded px-1.5 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Align Top
          </button>
          <button
            type="button"
            onClick={connectSelectedCardsInSequence}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <ThreadConnectIcon className="h-3 w-3" />
            Thread
          </button>
          <button
            type="button"
            onClick={() => deleteCards(selectedCardIds)}
            className="rounded p-1 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            title="Delete selected cards"
            aria-label="Delete selected cards"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2-Second Stationary Hover Note Popover (Image Cards Only) */}
      {imageNotePreview && previewedImageCard && previewedImageCard.type === 'image' && (
        <div
          className="pointer-events-none absolute z-30 w-72 rounded-xl border border-stone-200/95 bg-[#fdfcf9]/95 p-3.5 shadow-xl backdrop-blur-sm dark:border-stone-700 dark:bg-[#1d1b19]/95"
          style={{ left: imageNotePreview.x, top: imageNotePreview.y }}
          role="tooltip"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-red-700 uppercase dark:text-red-400">
            <ImageIcon className="h-3 w-3" />
            <span>Image Note</span>
          </div>
          <div className="mt-1 text-xs font-semibold text-stone-900 dark:text-stone-100">
            {getCardDisplayTitle(previewedImageCard)}
          </div>
          {previewedImageCard.imageCaption && (
            <div className="mt-0.5 text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {previewedImageCard.imageCaption}
            </div>
          )}
          <div className="mt-2 border-t border-stone-200/80 pt-2 text-xs leading-relaxed whitespace-pre-wrap text-stone-700 dark:border-stone-800 dark:text-stone-200">
            {previewedImageCard.content.trim() || (
              <span className="italic text-stone-400 dark:text-stone-500">
                No notes written for this image yet. Click the image to add notes.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Empty Board State Overlay */}
      {boardCards.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-stone-300/90 bg-[#fdfcf9]/95 p-6 text-center shadow-xl backdrop-blur-xs dark:border-stone-700 dark:bg-[#1d1b19]/95">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-400">
              <PinIcon className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-stone-900 dark:text-stone-100">
              This corkboard is ready for your first note
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              Pin docs, images, code snippets, or todolists, then draw red threads to connect them.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => addCard({ type: 'doc' })}
                className="flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
              >
                <DocumentIcon className="h-3.5 w-3.5" />
                Pin First Doc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* React Konva Infinite Stage */}
      {width > 0 && height > 0 && (
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          x={viewport.x}
          y={viewport.y}
          scaleX={viewport.scale}
          scaleY={viewport.scale}
          onTouchMove={handleStageTouchMove}
          onTouchEnd={handleStageTouchEnd}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          onMouseLeave={() => {
            handleStageMouseUp();
            clearImageHoverPreview();
          }}
        >
          {/* Layer 1: Infinite Corkboard Background */}
          <Layer>
            <Rect
              name="corkboard-bg"
              x={bgWorldRect.x}
              y={bgWorldRect.y}
              width={bgWorldRect.width}
              height={bgWorldRect.height}
              fill={corkTexture ? undefined : theme === 'dark' ? '#382C22' : '#D9C09D'}
              fillPatternImage={corkTexture ?? undefined}
              fillPatternRepeat="repeat"
            />
          </Layer>

          {/* Layer 2: Threads Behind Cards (Default) */}
          <Layer>{behindThreads.map(renderThreadNode)}</Layer>

          {/* Layer 3: Pinned Note Cards */}
          <Layer>
            {boardCards.map((card) => {
              const isMatch = searchMatchIds ? searchMatchIds.has(card.id) : false;
              const isDimmed = searchMatchIds ? !isMatch : false;
              return (
                <KonvaNoteCard
                  key={card.id}
                  card={card}
                  isSelected={selectedSet.has(card.id)}
                  isSearchMatch={isMatch}
                  isDimmedBySearch={isDimmed}
                  isConnectSource={connectionDraft?.sourceCardId === card.id}
                  isConnectTarget={connectionDraft?.hoveredTargetCardId === card.id}
                  showShadows={canvasPreferences.showPinShadows}
                  onSelect={selectCard}
                  onOpenDetail={setEditingCardId}
                  onDragStartCard={handleDragStartCard}
                  onDragMoveCard={handleDragMoveCard}
                  onDragEndCard={handleDragEndCard}
                  onResizeStart={commitHistorySnapshot}
                  onResizeCard={resizeCard}
                  onStartConnectDrag={handleStartConnectDrag}
                  onToggleTodoItem={toggleTodoItem}
                  onImageHoverMove={card.type === 'image' ? handleImageHoverMove : undefined}
                  onImageHoverEnd={card.type === 'image' ? handleImageHoverEnd : undefined}
                />
              );
            })}
          </Layer>

          {/* Layer 4: Threads Brought In Front of Cards */}
          <Layer>{frontThreads.map(renderThreadNode)}</Layer>

          {/* Layer 5: Interactive Overlay (Live Thread Drag & Marquee) */}
          <Layer listening={false}>
            {connectionDraft && draftSourceCard && (
              <KonvaDraftThread
                draft={connectionDraft}
                sourceCard={draftSourceCard}
                targetCard={draftTargetCard}
                color={canvasPreferences.defaultThreadColor}
              />
            )}

            {normalizedMarquee && (
              <Rect
                x={normalizedMarquee.x}
                y={normalizedMarquee.y}
                width={normalizedMarquee.width}
                height={normalizedMarquee.height}
                fill="rgba(185, 28, 28, 0.09)"
                stroke="#B91C1C"
                strokeWidth={1.2 / viewport.scale}
                dash={[6 / viewport.scale, 4 / viewport.scale]}
              />
            )}
          </Layer>
        </Stage>
      )}

      {/* Bottom-Left Canvas Navigation Controls */}
      <CanvasControls
        scale={viewport.scale}
        onZoomIn={() => zoomBy(1.18, width / 2, height / 2)}
        onZoomOut={() => zoomBy(0.85, width / 2, height / 2)}
        onResetZoom={resetZoom}
        onFitToScreen={handleFitToScreen}
      />

      {/* Bottom-Right Interactive Minimap */}
      {canvasPreferences.showMinimap && (
        <Minimap
          cards={boardCards}
          threads={boardThreads}
          viewport={viewport}
          stageWidth={width}
          stageHeight={height}
          selectedCardIds={selectedCardIds}
          onNavigateViewport={(nextX, nextY) =>
            setViewport(activeBoardId, { x: nextX, y: nextY, scale: viewport.scale })
          }
        />
      )}
    </div>
  );
}
