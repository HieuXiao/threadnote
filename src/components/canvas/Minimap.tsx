import { useMemo, useRef } from 'react';

import { type NoteCard, type ThreadConnection, type ViewportState } from '@/types';
import { CARD_COLORS, THREAD_COLORS } from '@/utils/cardStyles';
import { getCardPinAnchor } from '@/utils/geometry';

interface MinimapProps {
  cards: NoteCard[];
  threads: ThreadConnection[];
  viewport: ViewportState;
  stageWidth: number;
  stageHeight: number;
  selectedCardIds: string[];
  onNavigateViewport: (nextX: number, nextY: number) => void;
}

const MINIMAP_WIDTH = 188;
const MINIMAP_HEIGHT = 124;

export function Minimap({
  cards,
  threads,
  viewport,
  stageWidth,
  stageHeight,
  selectedCardIds,
  onNavigateViewport,
}: MinimapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const selectedSet = useMemo(() => new Set(selectedCardIds), [selectedCardIds]);

  const bounds = useMemo(() => {
    const viewWorldX = -viewport.x / viewport.scale;
    const viewWorldY = -viewport.y / viewport.scale;
    const viewWorldW = stageWidth > 0 ? stageWidth / viewport.scale : 1000;
    const viewWorldH = stageHeight > 0 ? stageHeight / viewport.scale : 700;

    let minX = viewWorldX;
    let minY = viewWorldY;
    let maxX = viewWorldX + viewWorldW;
    let maxY = viewWorldY + viewWorldH;

    for (const card of cards) {
      minX = Math.min(minX, card.x);
      minY = Math.min(minY, card.y);
      maxX = Math.max(maxX, card.x + card.width);
      maxY = Math.max(maxY, card.y + card.height);
    }

    const pad = 160;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;

    const worldWidth = Math.max(1, maxX - minX);
    const worldHeight = Math.max(1, maxY - minY);
    const scale = Math.min(MINIMAP_WIDTH / worldWidth, MINIMAP_HEIGHT / worldHeight);
    const offsetX = (MINIMAP_WIDTH - worldWidth * scale) / 2;
    const offsetY = (MINIMAP_HEIGHT - worldHeight * scale) / 2;

    return {
      minX,
      minY,
      scale,
      offsetX,
      offsetY,
      viewRect: {
        x: offsetX + (viewWorldX - minX) * scale,
        y: offsetY + (viewWorldY - minY) * scale,
        width: viewWorldW * scale,
        height: viewWorldH * scale,
      },
    };
  }, [cards, stageHeight, stageWidth, viewport]);

  const panToPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg || stageWidth <= 0 || stageHeight <= 0) return;
    const rect = svg.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    const worldX = (localX - bounds.offsetX) / bounds.scale + bounds.minX;
    const worldY = (localY - bounds.offsetY) / bounds.scale + bounds.minY;

    const nextViewportX = stageWidth / 2 - worldX * viewport.scale;
    const nextViewportY = stageHeight / 2 - worldY * viewport.scale;
    onNavigateViewport(nextViewportX, nextViewportY);
  };

  return (
    <div
      className="pointer-events-auto absolute right-4 bottom-4 z-20 overflow-hidden rounded-xl border border-stone-300/90 bg-[#fdfcf9]/95 shadow-lg backdrop-blur-xs select-none dark:border-stone-700 dark:bg-[#1d1b19]/95"
      aria-label="Board Minimap"
    >
      <div className="flex items-center justify-between border-b border-stone-200/80 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-500 uppercase dark:border-stone-800 dark:text-stone-400">
        <span>Minimap</span>
        <span className="font-mono text-[9px] text-stone-400 dark:text-stone-500">
          {cards.length} cards
        </span>
      </div>
      <svg
        ref={svgRef}
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        className="block cursor-pointer bg-[#dec8a9]/55 dark:bg-[#2c221a]/80"
        onMouseDown={(e) => {
          draggingRef.current = true;
          panToPointer(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (!draggingRef.current) return;
          panToPointer(e.clientX, e.clientY);
        }}
        onMouseUp={() => {
          draggingRef.current = false;
        }}
        onMouseLeave={() => {
          draggingRef.current = false;
        }}
      >
        {/* Threads */}
        {threads.map((thread) => {
          const source = cardMap.get(thread.sourceCardId);
          const target = cardMap.get(thread.targetCardId);
          if (!source || !target) return null;
          const a = getCardPinAnchor(source);
          const b = getCardPinAnchor(target);
          const x1 = bounds.offsetX + (a.x - bounds.minX) * bounds.scale;
          const y1 = bounds.offsetY + (a.y - bounds.minY) * bounds.scale;
          const x2 = bounds.offsetX + (b.x - bounds.minX) * bounds.scale;
          const y2 = bounds.offsetY + (b.y - bounds.minY) * bounds.scale;
          return (
            <line
              key={thread.id}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={THREAD_COLORS[thread.color].stroke}
              strokeWidth={1.1}
              opacity={0.75}
            />
          );
        })}

        {/* Cards */}
        {cards.map((card) => {
          const palette = CARD_COLORS[card.color];
          const rx = bounds.offsetX + (card.x - bounds.minX) * bounds.scale;
          const ry = bounds.offsetY + (card.y - bounds.minY) * bounds.scale;
          const rw = Math.max(4, card.width * bounds.scale);
          const rh = Math.max(3, card.height * bounds.scale);
          const isSelected = selectedSet.has(card.id);
          return (
            <rect
              key={card.id}
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              rx={1.5}
              fill={palette.surface}
              stroke={isSelected ? '#B91C1C' : palette.border}
              strokeWidth={isSelected ? 1.5 : 0.7}
            />
          );
        })}

        {/* Active Viewport Frame */}
        <rect
          x={bounds.viewRect.x}
          y={bounds.viewRect.y}
          width={Math.max(8, bounds.viewRect.width)}
          height={Math.max(8, bounds.viewRect.height)}
          rx={2}
          fill="rgba(185, 28, 28, 0.08)"
          stroke="#B91C1C"
          strokeWidth={1.3}
        />
      </svg>
    </div>
  );
}
