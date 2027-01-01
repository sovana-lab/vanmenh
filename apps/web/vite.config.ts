import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => ({
  plugins: mode === 'test' ? [] : [tailwindcss() as never],
  resolve: {
    preserveSymlinks: false,
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, '../..')],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('/node_modules/motion/') || norm.includes('/node_modules/framer-motion/')) {
            return 'motion-vendor';
          }
          if (norm.includes('/node_modules/three/')) {
            return 'three-vendor';
          }
          if (norm.includes('/node_modules/lucide-react/')) {
            return 'lucide-vendor';
          }
          if (
            norm.includes('/node_modules/@radix-ui/') ||
            norm.includes('/node_modules/@floating-ui/') ||
            norm.includes('/node_modules/aria-hidden/') ||
            norm.includes('/node_modules/react-remove-scroll') ||
            norm.includes('/node_modules/react-style-singleton/') ||
            norm.includes('/node_modules/use-callback-ref/') ||
            norm.includes('/node_modules/use-sidecar/') ||
            norm.includes('/node_modules/detect-node-es/') ||
            norm.includes('/node_modules/tailwind-merge/') ||
            norm.includes('/node_modules/clsx/') ||
            norm.includes('/node_modules/class-variance-authority/')
          ) {
            return 'radix-vendor';
          }
          if (
            norm.includes('/node_modules/@fontsource/be-vietnam-pro/files/') ||
            norm.includes('/node_modules/@fontsource/lxgw-wenkai-tc/files/')
          ) {
            return 'poster-font-sans';
          }
          if (
            norm.includes('/node_modules/@fontsource-variable/chiron-sung-hk/files/') ||
            norm.includes('/node_modules/@fontsource/newsreader/files/')
          ) {
            return 'poster-font-serif';
          }
          if (norm.includes('/node_modules/@fontsource/jetbrains-mono/files/')) {
            return 'poster-font-mono';
          }
          if (norm.includes('/node_modules/react') || norm.includes('/node_modules/scheduler/')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup-localstorage.ts'],
    include: [
      'tests/**/*.test.ts',
      'tests/**/*.test.tsx',
      'src/__tests__/**/*.test.ts',
      'src/__tests__/**/*.test.tsx',
    ],
    exclude: ['tests/e2e/**'],
    testTimeout: 15000,
    hookTimeout: 15000,
    fileParallelism: false,
  },
}));
