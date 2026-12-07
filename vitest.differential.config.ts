import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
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
