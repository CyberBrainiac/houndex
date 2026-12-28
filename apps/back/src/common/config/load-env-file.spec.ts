import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadEnvFile } from './load-env-file.js';

// Unit tests of change 261223-1016. Names come from openspec/specs/back-config/spec.md.

describe('Env file in development', () => {
  let folder: string;
  let file: URL;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'env-file-'));
    file = pathToFileURL(join(folder, '.env'));
    writeFileSync(file, 'APP_VERSION=from-file\n');
    vi.stubEnv('NODE_ENV', 'development');
    // Removes the variable now, and unstubAllEnvs() restores it after the test.
    vi.stubEnv('APP_VERSION', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(folder, { recursive: true });
  });

  it('Env file gives the variables', () => {
    loadEnvFile(file);

    expect(process.env.APP_VERSION).toBe('from-file');
  });

  it('Variable of the shell wins over the file', () => {
    vi.stubEnv('APP_VERSION', 'from-shell');

    loadEnvFile(file);

    expect(process.env.APP_VERSION).toBe('from-shell');
  });

  it('Missing env file is no error', () => {
    rmSync(file);

    expect(() => loadEnvFile(file)).not.toThrow();
    expect(process.env.APP_VERSION).toBeUndefined();
  });

  it('No env file outside development (SEC-07.1)', () => {
    for (const nodeEnv of ['production', 'test', undefined]) {
      vi.stubEnv('NODE_ENV', nodeEnv);

      loadEnvFile(file);

      expect(process.env.APP_VERSION).toBeUndefined();
    }
  });
});
