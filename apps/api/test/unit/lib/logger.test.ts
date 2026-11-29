import { describe, expect, it } from 'vitest';

import { createLogger } from '../../../src/lib/logger.js';

/** Collects log lines in memory, so the tests never write to stdout. */
function memoryStream() {
  const lines: Record<string, unknown>[] = [];
  const stream = {
    write(line: string) {
      lines.push(JSON.parse(line) as Record<string, unknown>);
    },
  };
  return { lines, stream };
}

describe('createLogger', () => {
  it('writes one JSON line per entry with the level as a label and an ISO timestamp', () => {
    const { lines, stream } = memoryStream();

    createLogger({ level: 'info' }, stream).info({ requestId: 'req-1' }, 'hello');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: 'info', msg: 'hello', requestId: 'req-1' });
    expect(lines[0]?.time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('drops entries below the configured level', () => {
    const { lines, stream } = memoryStream();
    const logger = createLogger({ level: 'warn' }, stream);

    logger.info('dropped');
    logger.warn('kept');

    expect(lines.map((line) => line.msg)).toEqual(['kept']);
  });

  it('writes nothing when the level is silent', () => {
    const { lines, stream } = memoryStream();

    createLogger({ level: 'silent' }, stream).error('dropped');

    expect(lines).toEqual([]);
  });

  it('carries bindings into child loggers', () => {
    const { lines, stream } = memoryStream();

    createLogger({ level: 'info' }, stream).child({ requestId: 'req-2' }).info('from child');

    expect(lines[0]).toMatchObject({ requestId: 'req-2', msg: 'from child' });
  });

  it('redacts personal data and credentials if they are ever logged', () => {
    const { lines, stream } = memoryStream();

    createLogger({ level: 'info' }, stream).info(
      {
        email: 'aarav.sharma@acme.test',
        salary: { amountMinor: 120000000, currency: 'INR' },
        employee: {
          email: 'aarav.sharma@acme.test',
          salary: { amountMinor: 120000000, currency: 'INR' },
        },
        req: { headers: { authorization: 'Bearer token', cookie: 'sid=abc' } },
      },
      'redaction',
    );

    expect(lines[0]).toMatchObject({
      email: '[Redacted]',
      salary: '[Redacted]',
      employee: { email: '[Redacted]', salary: '[Redacted]' },
      req: { headers: { authorization: '[Redacted]', cookie: '[Redacted]' } },
    });
    expect(JSON.stringify(lines[0])).not.toContain('aarav.sharma');
  });
});
