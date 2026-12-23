import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// The config of the Prisma CLI (openspec change 261217-1318, DB2).
// Prisma 7 reads no .env file. On the developer PC, the CLI reads DATABASE_URL from
// apps/back/.env. A variable of the shell or of CI wins over the file. In development,
// the back app and the worker load the same file with loadEnvFile() (openspec change 261223-1016, DE1).
const envFile = new URL('./.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Node.js cannot run the TypeScript of the app: the seed runs from the build
    // (`pnpm --filter back db:seed`) (openspec change 261217-1324, SQ7).
    seed: 'node --disable-proto=delete dist/seed.js',
  },
  // No env() here: `prisma generate` runs at each install, also with no DATABASE_URL.
  datasource: { url: process.env.DATABASE_URL },
});
