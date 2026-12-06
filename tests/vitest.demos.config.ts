import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import path from 'path';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const kuberRoot = path.resolve(__dirname, '..');

/**
 * Separate vitest config for GitHub Player demos tests.
 * Run: cd tests && npx vitest run --config vitest.demos.config.ts
 */
export default defineConfig({
  plugins: [
    nodePolyfills({
      globals: { Buffer: true, process: true },
      exclude: ['fs', 'child_process', 'module'],
    }),
  ],
  resolve: {
    alias: {
      '@kuber': path.resolve(kuberRoot, 'src'),
      '@xterm/xterm/css/xterm.css': path.resolve(__dirname, 'tests/kuber-vitest/stubs/xterm.css.ts'),
    },
  },
  server: {
    fs: { allow: [kuberRoot, '..'] },
  },
  optimizeDeps: {
    include: ['isomorphic-git', 'http-cache-semantics'],
  },
  test: {
    setupFiles: ['./tests/kuber-vitest/setup.ts'],
    include: ['tests/kuber-vitest/github-player-*.test.ts'],
  },
});
