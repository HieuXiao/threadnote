import { isTauri } from '@tauri-apps/api/core';

/**
 * Returns true when running inside the Tauri desktop WebView.
 */
export function isTauriRuntime(): boolean {
  return isTauri();
}
