import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': r('./src'),
      '@shared': r('./shared'),
      '@engine': r('./engine'),
      '@content': r('./content'),
    },
  },
  test: {
    environment: 'node',
    include: [
      'tests/engine/native-*.test.ts',
      'tests/oj-compat/native-toolchain.test.ts',
    ],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    maxWorkers: 1,
    minWorkers: 1,
  },
});
