import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The database tests (`pnpm --filter back test:db`) need a real PostgreSQL: DATABASE_URL of
// the test database `houndex_test` (openspec change 261217-1318, DB9).
// The tests read the source of @repo/shared, so they need no build of the package.
const sharedSource = fileURLToPath(
  new URL('../../packages/shared/src/index.ts', import.meta.url),
);

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { '@repo/shared': sharedSource },
  },
  test: {
    globals: true,
    // No __proto__ accessor, as in the app (SEC-03.15) (openspec change 261207-1136, IV3).
    execArgv: ['--disable-proto=delete'],
    root: './',
    include: ['test/**/*.db-spec.ts'],
    // A missing DATABASE_URL fails the run, not a silent skip.
    setupFiles: ['./test/helpers/require-database.ts'],
    // The files share one database, so they run one after another.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
