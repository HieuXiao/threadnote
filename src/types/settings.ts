import { type CanvasBackground } from '@/types/canvas';
import { type ThreadColor } from '@/types/thread';

export type ThemeMode = 'light' | 'dark';

export interface StorageSettingsState {
  /** User-selected Data Directory path chosen via native OS Explorer dialog (empty until chosen). */
  dataDirectory: string;
  isPersistenceConnected: false;
}

export interface CanvasPreferences {
  background: CanvasBackground;
  showMinimap: boolean;
  defaultThreadColor: ThreadColor;
  showPinShadows: boolean;
}
