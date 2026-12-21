import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The tests read the source of @repo/shared, so they need no build of the package.
const sharedSource = fileURLToPath(
  new URL('../../packages/shared/src/index.ts', import.meta.url),
);

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: {
    tsconfigPaths: true,
    alias: { '@repo/shared': sharedSource },
  },
  test: {
    globals: true,
    // No __proto__ accessor, as in the app (SEC-03.15) (openspec change 261207-1136, IV3).
    execArgv: ['--disable-proto=delete'],
    root: './',
    // Port 1 is closed: a query by mistake fails fast and touches no real database
    // (openspec change 261217-1318, DB4).
    env: { DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test' },
    include: ['**/*.spec.ts'],
  },
});
