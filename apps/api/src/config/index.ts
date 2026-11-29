import Joi from 'joi';

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export type NodeEnv = (typeof NODE_ENVS)[number];
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface Config {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly logLevel: LogLevel;
  readonly databaseUrl: string;
  readonly corsOrigin: string;
}

interface Env {
  NODE_ENV: NodeEnv;
  PORT: number;
  LOG_LEVEL: LogLevel;
  DATABASE_URL: string;
  CORS_ORIGIN: string;
}

const envSchema = Joi.object<Env, true>({
  NODE_ENV: Joi.string()
    .valid(...NODE_ENVS)
    .default('development'),
  PORT: Joi.number().integer().min(1).max(65535).default(3000),
  LOG_LEVEL: Joi.string()
    .valid(...LOG_LEVELS)
    .default('info'),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required(),
  CORS_ORIGIN: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),
})
  // The process environment always holds unrelated variables (PATH, HOME, ...).
  .unknown(true);

/**
 * Thrown when the environment is invalid. The message names each bad variable
 * but never includes its value, so secrets such as the database password
 * cannot reach the logs.
 */
export class ConfigError extends Error {
  override readonly name = 'ConfigError';
  readonly variables: readonly string[];

  constructor(variables: readonly string[], problems: readonly string[]) {
    super(`Invalid environment configuration:\n- ${problems.join('\n- ')}`);
    this.variables = variables;
  }
}

/** Validates the environment once at startup; the app refuses to start on error. */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): Config {
  // Not destructured: checking `result.error` narrows `result.value` to Env
  // (in Joi's types the error branch's value is `any`).
  const result = envSchema.validate(env, { abortEarly: false, convert: true });

  if (result.error) {
    const { details } = result.error;
    const variables = [...new Set(details.map((detail) => String(detail.path[0])))];
    const problems = details.map((detail) => detail.message);
    throw new ConfigError(variables, problems);
  }

  const { value } = result;
  return Object.freeze({
    nodeEnv: value.NODE_ENV,
    port: value.PORT,
    logLevel: value.LOG_LEVEL,
    databaseUrl: value.DATABASE_URL,
    corsOrigin: value.CORS_ORIGIN,
  });
}
