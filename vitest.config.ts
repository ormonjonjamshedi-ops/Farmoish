import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@farmoish/contracts': fileURLToPath(new URL('./src/contracts/index.ts', import.meta.url)) },
  },
  test: { globalSetup: './src/tools/vitest-pg.mjs', include: ['src/**/*.test.ts'], exclude: ['**/node_modules/**', '**/dist/**'] },
});
