export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const VALID_LOG_LEVELS: ReadonlySet<string> = new Set(['debug', 'info', 'warn', 'error']);

function parseLogLevel(value: string | undefined): LogLevel {
  if (value && VALID_LOG_LEVELS.has(value)) {
    return value as LogLevel;
  }
  return 'info';
}

export const env = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'ThreadNote',
  logLevel: parseLogLevel(import.meta.env.VITE_LOG_LEVEL),
  mode: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
