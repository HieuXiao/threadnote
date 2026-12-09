import {
  type CardColor,
  type CardType,
  type NoteCard,
  type ThreadColor,
  type ThreadDirection,
} from '@/types';

export interface CardColorPalette {
  id: CardColor;
  label: string;
  surface: string;
  headerBg: string;
  border: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  pinHead: string;
  pinHighlight: string;
  tagBg: string;
  tagText: string;
}

export const CARD_COLORS: Record<CardColor, CardColorPalette> = {
  cream: {
    id: 'cream',
    label: 'Archival Cream',
    surface: '#FFFDF8',
    headerBg: '#F7F2E7',
    border: '#E5DCCB',
    accent: '#B91C1C',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    pinHead: '#B91C1C',
    pinHighlight: '#FCA5A5',
    tagBg: '#F2ECE1',
    tagText: '#57534E',
  },
  yellow: {
    id: 'yellow',
    label: 'Sticky Amber',
    surface: '#FEF9DB',
    headerBg: '#FBF0BA',
    border: '#E9D68A',
    accent: '#B45309',
    textPrimary: '#292524',
    textSecondary: '#64543B',
    pinHead: '#B45309',
    pinHighlight: '#FDE68A',
    tagBg: '#F4E5A4',
    tagText: '#78350F',
  },
  sage: {
    id: 'sage',
    label: 'Lab Sage',
    surface: '#F2F7F2',
    headerBg: '#E4EFE4',
    border: '#C8DDC9',
    accent: '#166534',
    textPrimary: '#14291A',
    textSecondary: '#3F5D46',
    pinHead: '#15803D',
    pinHighlight: '#86EFAC',
    tagBg: '#DCEBDC',
    tagText: '#166534',
  },
  sky: {
    id: 'sky',
    label: 'Clinical Sky',
    surface: '#F2F7FC',
    headerBg: '#E3EEF9',
    border: '#C7DCF0',
    accent: '#1D4ED8',
    textPrimary: '#172554',
    textSecondary: '#475569',
    pinHead: '#1D4ED8',
    pinHighlight: '#93C5FD',
    tagBg: '#DCE9F7',
    tagText: '#1E40AF',
  },
  rose: {
    id: 'rose',
    label: 'Index Rose',
    surface: '#FDF3F3',
    headerBg: '#F9E4E4',
    border: '#EBCBCB',
    accent: '#9F1239',
    textPrimary: '#2E1418',
    textSecondary: '#6B4249',
    pinHead: '#BE123C',
    pinHighlight: '#FDA4AF',
    tagBg: '#F5D6D9',
    tagText: '#9F1239',
  },
  lavender: {
    id: 'lavender',
    label: 'Research Slate',
    surface: '#F6F4FB',
    headerBg: '#EBE6F6',
    border: '#D7CEE9',
    accent: '#6D28D9',
    textPrimary: '#1E1B2E',
    textSecondary: '#544D6B',
    pinHead: '#6D28D9',
    pinHighlight: '#C4B5FD',
    tagBg: '#E6DEF5',
    tagText: '#5B21B6',
  },
  slate: {
    id: 'slate',
    label: 'Graphite Card',
    surface: '#1F232A',
    headerBg: '#171A20',
    border: '#343A46',
    accent: '#E11D48',
    textPrimary: '#F5F5F4',
    textSecondary: '#A8A29E',
    pinHead: '#DC2626',
    pinHighlight: '#FCA5A5',
    tagBg: '#2C323D',
    tagText: '#D6D3D1',
  },
};

export const CARD_COLOR_LIST: CardColorPalette[] = Object.values(CARD_COLORS);

export interface CardTypeMeta {
  type: CardType;
  label: string;
  shortLabel: string;
  defaultColor: CardColor;
  defaultWidth: number;
  defaultHeight: number;
  titlePlaceholder: string;
  contentPlaceholder: string;
}

export const CARD_TYPE_META: Record<CardType, CardTypeMeta> = {
  doc: {
    type: 'doc',
    label: 'Doc',
    shortLabel: 'Doc',
    defaultColor: 'cream',
    defaultWidth: 280,
    defaultHeight: 200,
    titlePlaceholder: 'Untitled Doc',
    contentPlaceholder: 'Write your notes, document summary, or research findings here.',
  },
  image: {
    type: 'image',
    label: 'Image',
    shortLabel: 'Image',
    defaultColor: 'cream',
    defaultWidth: 320,
    defaultHeight: 265,
    titlePlaceholder: 'Pinned Image',
    contentPlaceholder: 'Add notes about this image (shown when hovering for 2s)...',
  },
  code: {
    type: 'code',
    label: 'Code',
    shortLabel: 'Code',
    defaultColor: 'slate',
    defaultWidth: 310,
    defaultHeight: 225,
    titlePlaceholder: 'Code Snippet',
    contentPlaceholder: 'Paste algorithm, query, or code snippet here...',
  },
  todolist: {
    type: 'todolist',
    label: 'Todolist',
    shortLabel: 'Todolist',
    defaultColor: 'yellow',
    defaultWidth: 275,
    defaultHeight: 225,
    titlePlaceholder: 'Untitled Todolist',
    contentPlaceholder: 'Optional notes for this checklist...',
  },
};

export function getCardDisplayTitle(card: Pick<NoteCard, 'title' | 'type'>): string {
  const trimmed = card.title.trim();
  return trimmed || CARD_TYPE_META[card.type].titlePlaceholder;
}

export interface ThreadColorToken {
  id: ThreadColor;
  label: string;
  stroke: string;
  highlight: string;
  tagBg: string;
  tagBorder: string;
  tagText: string;
}

export const THREAD_COLORS: Record<ThreadColor, ThreadColorToken> = {
  crimson: {
    id: 'crimson',
    label: 'Investigation Red',
    stroke: '#B91C1C',
    highlight: '#EF4444',
    tagBg: '#FFF8F6',
    tagBorder: '#DFB4AE',
    tagText: '#7F1D1D',
  },
  burgundy: {
    id: 'burgundy',
    label: 'Deep Burgundy',
    stroke: '#7F1D1D',
    highlight: '#B91C1C',
    tagBg: '#FDF6F6',
    tagBorder: '#D4B2B2',
    tagText: '#5C1414',
  },
  charcoal: {
    id: 'charcoal',
    label: 'Twine Charcoal',
    stroke: '#292524',
    highlight: '#57534E',
    tagBg: '#FAF9F7',
    tagBorder: '#CFC8BE',
    tagText: '#1C1917',
  },
  navy: {
    id: 'navy',
    label: 'Archive Navy',
    stroke: '#1E3A8A',
    highlight: '#3B82F6',
    tagBg: '#F4F7FC',
    tagBorder: '#BACCE8',
    tagText: '#1E3A8A',
  },
  forest: {
    id: 'forest',
    label: 'Pine Thread',
    stroke: '#166534',
    highlight: '#22C55E',
    tagBg: '#F3F9F4',
    tagBorder: '#B7D7BF',
    tagText: '#14532D',
  },
  amber: {
    id: 'amber',
    label: 'Ochre Cord',
    stroke: '#9A3412',
    highlight: '#D97706',
    tagBg: '#FFF9F2',
    tagBorder: '#E5C5A3',
    tagText: '#7C2D12',
  },
};

export const THREAD_COLOR_LIST: ThreadColorToken[] = Object.values(THREAD_COLORS);

export const THREAD_DIRECTION_LABELS: Record<ThreadDirection, string> = {
  forward: 'One-way →',
  bidirectional: 'Two-way ↔',
  none: 'No Arrow',
};
