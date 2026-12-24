import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { waitForBack } from './wait-for-back.mjs';

// Tests of change 261224-1117. Names come from openspec/specs/repo-config/spec.md.

const SCRIPT = fileURLToPath(new URL('./wait-for-back.mjs', import.meta.url));

/** Starts a server that answers with the given statuses in order, then with the last one. */
async function startServer(t, statuses) {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(`${req.method} ${req.url}`);
    res.statusCode = statuses[requests.length - 1] ?? statuses.at(-1);
    res.end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}`, requests, server };
}

describe('Start order of the dev task', () => {
  it('Wait ends when the health route answers', async (t) => {
    const { url, requests } = await startServer(t, [503, 503, 200]);

    assert.equal(await waitForBack(url, { intervalMs: 10 }), true);
    assert.deepEqual(requests, ['GET /health', 'GET /health', 'GET /health']);
  });

  it('Wait ends at the time limit', async (t) => {
    // A closed server gives a port that nothing listens on.
    const { url, server } = await startServer(t, [200]);
    server.close();
    await once(server, 'close');

    const result = await waitForBack(url, { timeoutMs: 100, intervalMs: 10 });
    assert.equal(result, false);
  });

  it('Wait command uses the API URL of the front app', async (t) => {
    const { url, requests } = await startServer(t, [200]);

    // A command with an exit code other than 0 rejects.
    await promisify(execFile)(process.execPath, [SCRIPT], {
      env: { ...process.env, NEXT_PUBLIC_API_URL: url },
    });
    assert.deepEqual(requests, ['GET /health']);
  });
});
