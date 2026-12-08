export type CanvasBackground = 'cork' | 'cork-grid' | 'paper-dots';

export interface ViewportState {
  x: number;
  y: number;
  scale: number;
}

export interface MarqueeRect {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export interface ConnectionDraft {
  sourceCardId: string;
  currentX: number;
  currentY: number;
  hoveredTargetCardId: string | null;
}

export interface Point {
  x: number;
  y: number;
}
