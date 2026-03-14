type LogContext = Record<string, unknown>;

function formatMessage(
  level: string,
  emoji: string,
  message: string,
  context?: LogContext,
): string {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] ${emoji} ${level}: ${message}`;
  if (context) {
    return `${base} ${JSON.stringify(context)}`;
  }
  return base;
}

export function info(message: string, context?: LogContext): void {
  console.log(formatMessage('INFO', '📋', message, context));
}

export function warn(message: string, context?: LogContext): void {
  console.warn(formatMessage('WARN', '⚠️', message, context));
}

export function error(message: string, context?: LogContext): void {
  console.error(formatMessage('ERROR', '❌', message, context));
}

export function debug(message: string, context?: LogContext): void {
  console.log(formatMessage('DEBUG', '🔍', message, context));
}
