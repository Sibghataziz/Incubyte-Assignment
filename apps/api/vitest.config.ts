import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Shared by both projects (each one sets `extends: true`).
    environment: 'node',
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,

    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'html'],
    },

    projects: [
      {
        extends: true,
        test: {
          // No I/O: no network, file system or real clock.
          name: 'unit',
          include: ['test/unit/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          // Real PostgreSQL. Files share one test database, so they run one at a time.
          name: 'integration',
          include: ['test/integration/**/*.test.ts', 'test/contract/**/*.test.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
