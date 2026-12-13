import { defineConfig } from 'vitest/config';

export default defineConfig({
  // NTFS under WSL2 does not deliver file change events reliably
  server: { watch: { usePolling: true }, proxy: { '/api': 'http://localhost:8787' } }, // the API is the server from `npm run server`
  test: { globals: true, environment: 'node', include: ['src/**/*.test.ts'], testTimeout: 30_000 }, // the server tests start a Postgres in-process, which takes seconds on a busy machine
});
