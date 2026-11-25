import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@sovana/geo-time/data': path.resolve(__dirname, 'packages/geo-time/dist/data.js'),
      '@sovana/geo-time': path.resolve(__dirname, 'packages/geo-time/dist/index.js'),
      '@sovana/kernel/data': path.resolve(__dirname, 'packages/kernel/dist/data.js'),
      '@sovana/kernel': path.resolve(__dirname, 'packages/kernel/dist/index.js'),
      '@sovana/solver/data': path.resolve(__dirname, 'packages/solver/dist/data.js'),
      '@sovana/solver': path.resolve(__dirname, 'packages/solver/dist/index.js'),
      '@vanmenh/kb/lazy': path.resolve(__dirname, 'kb/lazy.ts'),
      '@vanmenh/kb': path.resolve(__dirname, 'kb/index.ts'),
      '@vanmenh/rectification-bank': path.resolve(__dirname, 'rectification-bank/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/differential/**/*.test.ts'],
    testTimeout: 30000,
  },
});
