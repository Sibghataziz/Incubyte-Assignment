import { describe, expect, it } from 'vitest';

import { ConfigError, loadConfig } from '../../../src/config/index.js';

const validEnv = {
  DATABASE_URL: 'postgres://acme:s3cret-pass@localhost:5432/acme',
  CORS_ORIGIN: 'http://localhost:5173',
};

function errorFrom(env: Record<string, string | undefined>): ConfigError {
  try {
    loadConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error('expected loadConfig to throw a ConfigError');
}

describe('loadConfig', () => {
  it('returns typed config with defaults for optional variables', () => {
    expect(loadConfig(validEnv)).toEqual({
      nodeEnv: 'development',
      port: 3000,
      logLevel: 'info',
      databaseUrl: 'postgres://acme:s3cret-pass@localhost:5432/acme',
      corsOrigin: 'http://localhost:5173',
    });
  });

  it('reads every variable when set, converting PORT to a number', () => {
    const config = loadConfig({
      ...validEnv,
      NODE_ENV: 'production',
      PORT: '8080',
      LOG_LEVEL: 'warn',
    });

    expect(config.nodeEnv).toBe('production');
    expect(config.port).toBe(8080);
    expect(config.logLevel).toBe('warn');
  });

  it('accepts the postgresql:// scheme', () => {
    const url = 'postgresql://acme:pw@db.internal:5432/acme';
    expect(loadConfig({ ...validEnv, DATABASE_URL: url }).databaseUrl).toBe(url);
  });

  it('ignores unrelated environment variables', () => {
    expect(() => loadConfig({ ...validEnv, PATH: '/usr/bin', HOME: '/home/acme' })).not.toThrow();
  });

  it('returns a frozen object', () => {
    expect(Object.isFrozen(loadConfig(validEnv))).toBe(true);
  });

  it.each([
    ['DATABASE_URL is missing', { DATABASE_URL: undefined }, 'DATABASE_URL'],
    [
      'DATABASE_URL is not a postgres URL',
      { DATABASE_URL: 'mysql://localhost/acme' },
      'DATABASE_URL',
    ],
    ['CORS_ORIGIN is missing', { CORS_ORIGIN: undefined }, 'CORS_ORIGIN'],
    ['CORS_ORIGIN is not an http(s) URL', { CORS_ORIGIN: 'localhost:5173' }, 'CORS_ORIGIN'],
    ['PORT is not a number', { PORT: 'abc' }, 'PORT'],
    ['PORT is 0', { PORT: '0' }, 'PORT'],
    ['PORT is above 65535', { PORT: '65536' }, 'PORT'],
    ['PORT is not an integer', { PORT: '3000.5' }, 'PORT'],
    ['NODE_ENV is unknown', { NODE_ENV: 'staging' }, 'NODE_ENV'],
    ['LOG_LEVEL is unknown', { LOG_LEVEL: 'verbose' }, 'LOG_LEVEL'],
  ])('rejects the config when %s', (_case, override, variable) => {
    const error = errorFrom({ ...validEnv, ...override });

    expect(error.variables).toEqual([variable]);
  });

  it('reports every invalid variable at once', () => {
    const error = errorFrom({ PORT: 'abc', NODE_ENV: 'staging' });

    expect(error.variables).toEqual(
      expect.arrayContaining(['DATABASE_URL', 'CORS_ORIGIN', 'PORT', 'NODE_ENV']),
    );
    expect(error.variables).toHaveLength(4);
  });

  it('names the variables in the message without leaking their values', () => {
    const error = errorFrom({
      ...validEnv,
      DATABASE_URL: 'mysql://acme:s3cret-pass@localhost/acme',
    });

    expect(error.message).toContain('DATABASE_URL');
    expect(error.message).not.toContain('s3cret-pass');
  });
});
