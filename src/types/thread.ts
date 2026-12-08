export type ThreadColor = 'crimson' | 'burgundy' | 'charcoal' | 'navy' | 'forest' | 'amber';

export type ThreadDirection = 'none' | 'forward' | 'bidirectional';

export type ThreadLayer = 'behind' | 'front';

export interface ThreadConnection {
  id: string;
  boardId: string;
  sourceCardId: string;
  targetCardId: string;
  color: ThreadColor;
  label: string;
  description: string;
  direction: ThreadDirection;
  /** Whether the thread renders behind note cards (default) or in front of them. */
  layer: ThreadLayer;
  /** Normalized position of the label along the string curve (0.12 to 0.88, default 0.5). */
  labelPosition: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateThreadInput {
  sourceCardId: string;
  targetCardId: string;
  color?: ThreadColor;
  label?: string;
  description?: string;
  direction?: ThreadDirection;
  layer?: ThreadLayer;
  labelPosition?: number;
}
