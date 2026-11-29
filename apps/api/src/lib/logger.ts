import { pino } from 'pino';
import type { DestinationStream, Logger } from 'pino';

import type { LogLevel } from '../config/index.js';

export type { Logger } from 'pino';

export interface LoggerOptions {
  readonly level: LogLevel;
}

/**
 * Personal data and credentials are replaced with "[Redacted]" wherever they
 * appear at the top level or one level down. Request bodies are never logged
 * (see middleware/request-logger.ts); this is the second line of defence.
 */
export const REDACT_PATHS: readonly string[] = [
  'email',
  'salary',
  '*.email',
  '*.salary',
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
];

/**
 * Creates the application logger: one JSON line per entry, level as a label,
 * ISO UTC timestamps. Request handlers use `logger.child({ requestId })`.
 * Writes to stdout unless a destination is given (tests pass an in-memory one).
 */
export function createLogger(options: LoggerOptions, destination?: DestinationStream): Logger {
  return pino(
    {
      level: options.level,
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level: (label) => ({ level: label }),
      },
      redact: { paths: [...REDACT_PATHS] },
    },
    destination,
  );
}
