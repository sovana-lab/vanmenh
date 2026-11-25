import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [],
  resolve: {
    preserveSymlinks: false,
  },
  optimizeDeps: {
    exclude: ['@sovana/geo-time', '@sovana/kernel', '@sovana/solver'],
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, '../../..')],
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
          if (norm.includes('/sovana/packages/') || norm.includes('/node_modules/@sovana/')) {
            return 'sovana-engine';
          }
          if (norm.includes('/vanmenh/kb/chunks/')) {
            const match = /\/vanmenh\/kb\/chunks\/([^/.]+)/.exec(norm);
            if (match) return `vanmenh-kb-${match[1]}`;
          }
          if (norm.includes('/vanmenh/kb/')) {
            return 'vanmenh-kb-loader';
          }
          if (norm.includes('/vanmenh/rectification-bank/')) {
            return 'vanmenh-rect-bank';
          }
          if (
            norm.includes('/node_modules/three/') ||
            norm.includes('/node_modules/@react-three/')
          ) {
            return 'three-sanctuary-vendor';
          }
          if (norm.includes('/node_modules/motion/') || norm.includes('/node_modules/framer-motion/')) {
            return 'motion-vendor';
          }
          if (norm.includes('/node_modules/lucide-react/')) {
            return 'lucide-vendor';
          }
          if (norm.includes('/node_modules/@fontsource/be-vietnam-pro/files/')) {
            return 'poster-font-sans';
          }
          if (norm.includes('/node_modules/@fontsource/newsreader/files/')) {
            return 'poster-font-serif';
          }
          if (norm.includes('/node_modules/@fontsource/jetbrains-mono/files/')) {
            return 'poster-font-mono';
          }
          if (norm.includes('/node_modules/react')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    exclude: ['tests/e2e/**'],
  },
});
