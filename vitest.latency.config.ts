import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['tests/chart-latency.test.ts'], testTimeout: 60000 },
});
