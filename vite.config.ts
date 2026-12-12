import { defineConfig } from 'vitest/config';

export default defineConfig({
  // NTFS under WSL2 does not deliver file change events reliably
  server: { watch: { usePolling: true } },
  test: { globals: true, environment: 'node', include: ['src/**/*.test.ts'] },
});
