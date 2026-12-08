import { type MarqueeRect, type NoteCard, type Point, type ViewportState } from '@/types';

export const MIN_CARD_WIDTH = 190;
export const MIN_CARD_HEIGHT = 120;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.5;

/**
 * Pushpin anchor point at the top-center of a card where threads visually attach.
 */
export function getCardPinAnchor(card: Pick<NoteCard, 'x' | 'y' | 'width'>): Point {
  return {
    x: card.x + card.width / 2,
    y: card.y + 14,
  };
}

export function clampZoom(scale: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
}

export function screenToWorld(screenPoint: Point, viewport: ViewportState): Point {
  return {
    x: (screenPoint.x - viewport.x) / viewport.scale,
    y: (screenPoint.y - viewport.y) / viewport.scale,
  };
}

export function normalizeMarqueeRect(marquee: MarqueeRect): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  return {
    x: Math.min(marquee.startX, marquee.currentX),
    y: Math.min(marquee.startY, marquee.currentY),
    width: Math.abs(marquee.currentX - marquee.startX),
    height: Math.abs(marquee.currentY - marquee.startY),
  };
}

export function doesCardIntersectRect(
  card: Pick<NoteCard, 'x' | 'y' | 'width' | 'height'>,
  rect: { x: number; y: number; width: number; height: number },
): boolean {
  return !(
    card.x + card.width < rect.x ||
    card.x > rect.x + rect.width ||
    card.y + card.height < rect.y ||
    card.y > rect.y + rect.height
  );
}

export function isPointInsideCard(
  point: Point,
  card: Pick<NoteCard, 'x' | 'y' | 'width' | 'height'>,
  padding = 8,
): boolean {
  return (
    point.x >= card.x - padding &&
    point.x <= card.x + card.width + padding &&
    point.y >= card.y - padding &&
    point.y <= card.y + card.height + padding
  );
}

export function computeFitViewport(
  cards: NoteCard[],
  containerWidth: number,
  containerHeight: number,
  padding = 90,
): ViewportState {
  if (cards.length === 0 || containerWidth <= 0 || containerHeight <= 0) {
    return { x: 0, y: 0, scale: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const card of cards) {
    minX = Math.min(minX, card.x);
    minY = Math.min(minY, card.y);
    maxX = Math.max(maxX, card.x + card.width);
    maxY = Math.max(maxY, card.y + card.height);
  }

  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);
  const availableWidth = Math.max(120, containerWidth - padding * 2);
  const availableHeight = Math.max(120, containerHeight - padding * 2);

  const scale = clampZoom(
    Math.min(availableWidth / contentWidth, availableHeight / contentHeight, 1.1),
  );
  const centerX = minX + contentWidth / 2;
  const centerY = minY + contentHeight / 2;

  return {
    scale,
    x: containerWidth / 2 - centerX * scale,
    y: containerHeight / 2 - centerY * scale,
  };
}
