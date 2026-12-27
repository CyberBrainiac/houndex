import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

// Tests of the containers of the server (openspec change 261226-1420). Names come from
// openspec/changes/261226-1420-server-containers/specs/server-containers/spec.md.
// Build the images first: pnpm docker:build.

const run = promisify(execFile);
const file = (path) => fileURLToPath(new URL(path, import.meta.url));

const hasDocker = await run('docker', ['version'])
  .then(() => true)
  .catch(() => false);
const skip = hasDocker ? false : 'docker is not installed';

const COMMIT = '1'.repeat(40);
const IMAGES = ['back', 'front', 'migrate'];
const env = { ...process.env, HOUNDEX_IMAGES: 'template' };

/** Runs `docker compose` with the compose file of the server and the changes for the test. */
function compose(args, commit = COMMIT) {
  return run(
    'docker',
    [
      'compose',
      '--project-name',
      'houndex-test',
      '--file',
      file('../../deploy/compose.yaml'),
      '--file',
      file('./stack.compose.yaml'),
      ...args,
    ],
    { env: { ...env, HOUNDEX_COMMIT: commit }, timeout: 180_000 },
  );
}

/** The address of Caddy on this computer. */
let site;

/** Sends a request as `cloudflared` does: `CF-Connecting-IP` has the address of the client. */
function send(path, { ip = '203.0.113.1', headers = {}, ...init } = {}) {
  return fetch(`${site}${path}`, {
    redirect: 'manual',
    ...init,
    headers: { 'CF-Connecting-IP': ip, ...headers },
  });
}

describe('Containers of the server', { skip }, () => {
  before(async () => {
    env.HOUNDEX_SECRETS = await mkdtemp(join(tmpdir(), 'houndex-secrets-'));
    await writeFile(
      join(env.HOUNDEX_SECRETS, 'postgres.env'),
      'DATABASE_URL=postgresql://houndex@db:5432/houndex\n',
    );
    await writeFile(
      join(env.HOUNDEX_SECRETS, 'cloudflared.env'),
      'TUNNEL_TOKEN=not-used\n',
    );
    for (const name of IMAGES) {
      await run('docker', [
        'tag',
        `template-${name}`,
        `template-${name}:${COMMIT}`,
      ]);
    }

    await compose(['up', '--detach', '--wait', 'db']);
    await compose(['run', '--rm', 'migrate']);
    // It rejects when a container stops or does not become healthy.
    await compose([
      'up',
      '--detach',
      '--wait',
      '--wait-timeout',
      '120',
      'back',
      'worker',
      'front',
      'caddy',
    ]);
    const { stdout } = await compose(['port', 'caddy', '80']);
    site = `http://${stdout.trim()}`;
  });

  after(async () => {
    await compose([
      '--profile',
      'release',
      'down',
      '--volumes',
      '--timeout',
      '5',
    ]);
    for (const name of IMAGES) {
      await run('docker', ['rmi', `template-${name}:${COMMIT}`]);
    }
    await rm(env.HOUNDEX_SECRETS, { recursive: true, force: true });
  });

  describe('Paths of the site', () => {
    it('API path reaches the back app', async () => {
      const res = await send('/backend/health');

      assert.equal(res.status, 200);
      assert.equal((await res.json()).data.status, 'ok');
    });

    it('Other path reaches the front app', async () => {
      const res = await send('/');

      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
      assert.ok(res.headers.get('content-security-policy'));
    });

    it('CSP report reaches the front app (SEC-10.8)', async () => {
      const res = await send('/api/csp-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/csp-report' },
        body: JSON.stringify({
          'csp-report': {
            'document-uri': 'https://houndex.online/',
            'violated-directive': 'script-src',
            'blocked-uri': 'inline',
          },
        }),
      });

      assert.equal(res.status, 204);
    });
  });

  describe('Client IP address behind the tunnel', () => {
    it('Changed X-Forwarded-For gives no new limit (SEC-09.8)', async () => {
      const statuses = [];
      for (let i = 0; i < 101; i++) {
        const res = await send('/backend/me', {
          ip: '203.0.113.7',
          headers: { 'X-Forwarded-For': `198.51.100.${i}` },
        });
        statuses.push(res.status);
      }

      assert.deepEqual(statuses.slice(0, 100), Array(100).fill(401));
      assert.equal(statuses[100], 429);
    });

    it('Other client has its own limit (SEC-09.8)', async () => {
      const limited = await send('/backend/me', { ip: '203.0.113.7' });
      const other = await send('/backend/me', { ip: '203.0.113.8' });

      assert.equal(limited.status, 429);
      assert.equal(other.status, 401);
    });
  });

  describe('Worker container', () => {
    it('Worker runs', async () => {
      // `docker compose up --wait` of the start ended with 0.
      const { stdout } = await compose(['logs', 'worker']);

      assert.match(stdout, /Worker is running/);
    });
  });

  describe('Settings of the containers', () => {
    it('Version is the commit', async () => {
      const res = await send('/backend/health');

      assert.equal((await res.json()).data.version, COMMIT);
    });

    it('Missing commit stops the start', async () => {
      await assert.rejects(compose(['config'], ''), /HOUNDEX_COMMIT/);
    });
  });

  describe('Request during a restart', () => {
    it('Request waits for the back app', async () => {
      await compose(['stop', 'back']);

      const [res] = await Promise.all([
        send('/backend/health'),
        compose(['start', 'back']),
      ]);

      assert.equal(res.status, 200);
    });
  });
});
