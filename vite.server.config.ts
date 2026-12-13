import { defineConfig } from 'vite';

// The server and its replay worker, bundled for Node into dist-server (npm packages stay external).
export default defineConfig({
  build: {
    ssr: true, copyPublicDir: false, outDir: 'dist-server', target: 'node22',
    rollupOptions: { input: { main: 'src/server/main.ts', worker: 'src/server/worker.ts' } },
  },
});
