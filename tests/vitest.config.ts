import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import path from 'path';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// tests/ is inside kuber monorepo, kuberRoot is the parent directory.
const kuberRoot = path.resolve(__dirname, '..');

export default defineConfig({
  plugins: [
    nodePolyfills({
      globals: {
        Buffer: true,
        process: true,
      },
      // Don't polyfill fs/child_process — tests need real Node.js access
      // (build-output.test.ts reads dist/ files). Kuber source code doesn't
      // import these modules; only isomorphic-git needs Buffer/process.
      exclude: ['fs', 'child_process', 'module'],
    }),
  ],
  resolve: {
    alias: {
      // Clean alias for test imports
      '@kuber': path.resolve(kuberRoot, 'src'),
      // CSS import is a no-op in Node.js tests
      '@xterm/xterm/css/xterm.css': path.resolve(__dirname, 'tests/kuber-vitest/stubs/xterm.css.ts'),
    },
  },
  server: {
    fs: {
      allow: [kuberRoot, '..'],
    },
  },
  optimizeDeps: {
    include: ['isomorphic-git', 'http-cache-semantics'],
  },
  test: {
    setupFiles: ['./tests/kuber-vitest/setup.ts'],
    include: ['tests/kuber-vitest/**/*.test.ts'],
    exclude: ['tests/kuber-vitest/github-player-*.test.ts'],
  },
});
