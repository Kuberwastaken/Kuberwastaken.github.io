import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

// The portfolio's React files are .js with JSX in them (CRA convention), so
// esbuild has to treat src/**/*.js as JSX. The OS layer is TypeScript.
export default defineConfig({
  base: '/',
  plugins: [
    react({ include: /\.(js|jsx|ts|tsx)$/ }),
    nodePolyfills({ globals: { Buffer: true, process: true } }),
  ],
  esbuild: {
    loader: 'tsx',
    include: /src\/.*\.(js|jsx|ts|tsx)$/,
    exclude: [],
  },
  optimizeDeps: {
    include: ['isomorphic-git', 'http-cache-semantics'],
    esbuildOptions: { loader: { '.js': 'jsx' } },
  },
  build: {
    outDir: 'build',
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
  },
  server: { port: 3000 },
});
