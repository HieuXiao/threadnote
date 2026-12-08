/**
 * Canonical relative subdirectory structure inside a user-defined ThreadNote Data Directory.
 *
 * Architectural rules:
 * - Never hardcode a default user data directory path.
 * - Never store user data inside the application installation directory.
 * - All filesystem and SQLite paths must be resolved inside the user-selected Data Directory
 *   through the Rust backend boundary.
 */
export const DATA_DIRECTORY_LAYOUT = {
  database: 'database',
  boards: 'boards',
  notes: 'notes',
  images: 'assets/images',
  documents: 'assets/documents',
  attachments: 'assets/attachments',
  backups: 'backups',
  config: 'config',
} as const;

export type StorageCategory = keyof typeof DATA_DIRECTORY_LAYOUT;
export type DataDirectoryRelativePath = (typeof DATA_DIRECTORY_LAYOUT)[StorageCategory];

export interface DataDirectoryReference {
  /** Absolute path chosen by the user at runtime via the native folder dialog. */
  readonly rootPath: string;
}
