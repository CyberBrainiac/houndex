import { existsSync } from 'node:fs';
import { isDevelopment } from '../environment.js';

/** `apps/back/.env`: the path is the same from `src/` and from `dist/`. */
const ENV_FILE = new URL('../../../.env', import.meta.url);

/**
 * Loads `apps/back/.env` into `process.env`, in development only. A variable of the shell
 * wins over the file. No file is no error (openspec change 261223-1016, DE1, DE2).
 */
export function loadEnvFile(file: URL = ENV_FILE): void {
  if (isDevelopment() && existsSync(file)) process.loadEnvFile(file);
}
