export const TRASH_RETENTION_DAYS = 15;

export interface Board {
  id: string;
  title: string;
  isTrashed: boolean;
  trashedAt?: string;
  createdAt: string;
  updatedAt: string;
  accentColor: string;
}
