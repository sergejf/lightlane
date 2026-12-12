import { defineConfig } from 'vitest/config';

// The bot runs over every track: minutes, not seconds, so they are kept out of `npm test`.
export default defineConfig({ test: { globals: true, environment: 'node', include: ['src/**/*.slow.ts'], testTimeout: 300_000 } });
