export type CardType = 'doc' | 'image' | 'code' | 'todolist';

export type CardColor = 'cream' | 'yellow' | 'sage' | 'sky' | 'rose' | 'lavender' | 'slate';

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteCard {
  id: string;
  boardId: string;
  type: CardType;
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: CardColor;
  createdAt: string;
  updatedAt: string;
  // Type-specific fields
  imageUrl?: string;
  /** Relative asset path inside the board folder (e.g. "assets/scan-a1b2c3.png"). */
  imageAsset?: string;
  imageCaption?: string;
  documentName?: string;
  documentFormat?: string;
  documentSize?: string;
  todoItems?: TodoItem[];
  codeLanguage?: string;
}

export interface CreateCardInput {
  type: CardType;
  title?: string;
  content?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: CardColor;
  imageUrl?: string;
  imageCaption?: string;
  documentName?: string;
  documentFormat?: string;
  documentSize?: string;
  todoItems?: TodoItem[];
  codeLanguage?: string;
}
