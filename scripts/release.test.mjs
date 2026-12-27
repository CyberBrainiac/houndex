import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import {
  access,
  chmod,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// Tests of the scripts in deploy/ (openspec change 261226-1422). Names come from
// openspec/changes/261226-1422-release-scripts/specs/release/spec.md.
// The programs `docker`, `pg_dump` and `systemctl` are test programs that write each call to a file.

const DEPLOY = fileURLToPath(new URL('../deploy', import.meta.url));
const skip = process.platform === 'win32' ? 'the scripts need Bash' : false;
const PASSWORD = 'secret-value-123';

const PROGRAMS = {
  // FAIL_ON: a call that has this text and the commit FAIL_COMMIT fails.
  docker: `#!/usr/bin/env bash
echo "\${HOUNDEX_COMMIT:-none} docker $*" >> "$CALLS"
if [[ -n \${FAIL_ON:-} && $* == *"$FAIL_ON"* && \${FAIL_COMMIT:-$HOUNDEX_COMMIT} == "$HOUNDEX_COMMIT" ]]; then exit 1; fi
if [[ $* == *wget* ]]; then echo "{\\"data\\":{\\"version\\":\\"\${VERSION:-$HOUNDEX_COMMIT}\\"}}"; fi
`,
  pg_dump: `#!/usr/bin/env bash
echo "pg_dump $*" >> "$CALLS"
for arg in "$@"; do [[ $arg == --file=* ]] && echo copy > "\${arg#--file=}"; done
[[ -z \${FAIL_PG_DUMP:-} ]]
`,
  systemctl: `#!/usr/bin/env bash
echo "systemctl $*" >> "$CALLS"
`,
};

/** Runs a program and gives its exit code and its output. It never rejects. */
function run(file, args, { env = {}, input = '', cwd } = {}) {
  return new Promise((resolve) => {
    const child = execFile(
      file,
      args,
      { cwd, env: { ...process.env, ...env } },
      (error, stdout, stderr) =>
        resolve({ code: error ? error.code : 0, stdout, stderr }),
    );
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

/** Runs Git in the folder and gives its output. */
async function git(cwd, ...args) {
  const identity = [
    '-c',
    'user.name=test',
    '-c',
    'user.email=test@example.com',
  ];
  const result = await run('git', [...identity, ...args], { cwd });
  assert.equal(result.code, 0, result.stderr);
  return result.stdout.trim();
}

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

describe('Release scripts', { skip }, () => {
  let base; // The folder of all tests: the test programs and the repository.
  let root; // In the place of /srv/houndex, new for each test.
  let env;
  let A, B, C; // The commits.

  before(async () => {
    base = await mkdtemp(join(tmpdir(), 'houndex-release-'));
    await mkdir(join(base, 'programs'));
    for (const [name, text] of Object.entries(PROGRAMS)) {
      await writeFile(join(base, 'programs', name), text);
      await chmod(join(base, 'programs', name), 0o755);
    }

    const origin = join(base, 'origin');
    await cp(DEPLOY, join(origin, 'deploy'), { recursive: true });
    await git(origin, 'init', '--quiet', '--initial-branch=main');
    await git(origin, 'add', '.');
    const commit = async (message) => {
      await git(origin, 'commit', '--quiet', '--allow-empty', '-m', message);
      return git(origin, 'rev-parse', 'HEAD');
    };
    A = await commit('A');
    B = await commit('B');
    await git(origin, 'switch', '--quiet', '--create', 'other');
    C = await commit('C');
    await git(origin, 'switch', '--quiet', 'main');
  });

  after(() => rm(base, { recursive: true, force: true }));

  beforeEach(async () => {
    root = await mkdtemp(join(base, 'root-'));
    await git(
      base,
      'clone',
      '--quiet',
      join(base, 'origin'),
      join(root, 'repo'),
    );
    await mkdir(join(root, 'secrets'));
    await mkdir(join(root, 'backups'));
    await writeFile(
      join(root, 'secrets/postgres.env'),
      `POSTGRES_USER=houndex\nPOSTGRES_DB=houndex\nPOSTGRES_PASSWORD=${PASSWORD}\n`,
    );
    await writeFile(
      join(root, 'secrets/cloudflared.env'),
      'TUNNEL_TOKEN=abc\n',
    );
    env = {
      PATH: `${join(base, 'programs')}:${process.env.PATH}`,
      CALLS: join(root, 'calls'),
      HOUNDEX_ROOT: root,
    };
  });

  /** The calls of the test programs, one line for each. */
  const calls = async () =>
    (await exists(env.CALLS))
      ? (await readFile(env.CALLS, 'utf8')).trim().split('\n')
      : [];

  /** The deploy key sends this text. */
  const sendCommand = (text, more = {}) =>
    run('bash', [join(root, 'repo/deploy/gate.sh')], {
      env: { ...env, ...more, SSH_ORIGINAL_COMMAND: text },
    });

  const release = (commit, more = {}) =>
    run('bash', [join(root, 'repo/deploy/release.sh'), commit], {
      env: { ...env, ...more },
    });

  const releasedCommit = async () =>
    (await readFile(join(root, 'release'), 'utf8')).trim();

  describe('Accepted commits', () => {
    it('Commit of main is accepted', async () => {
      const { code, stderr } = await sendCommand(B);

      assert.equal(code, 0, stderr);
      assert.equal(await releasedCommit(), B);
    });

    it('Other command is refused (SEC-05.13)', async () => {
      for (const text of ['', 'bash', `${B}; id`]) {
        assert.equal((await sendCommand(text)).code, 2, text);
      }
      assert.deepEqual(await calls(), []);
    });

    it('Commit of another branch is refused (SEC-05.13)', async () => {
      assert.equal((await sendCommand(C)).code, 4);
      assert.deepEqual(await calls(), []);
    });

    it('Second release at the same time is refused', async () => {
      const lock = spawn('flock', [
        join(root, 'release.lock'),
        'sh',
        '-c',
        'echo locked; exec sleep 60',
      ]);
      await new Promise((resolve) => lock.stdout.once('data', resolve));

      const { code } = await sendCommand(B);
      lock.kill();

      assert.equal(code, 3);
      assert.deepEqual(await calls(), []);
    });
  });

  describe('Steps of a release', () => {
    it('Order of the steps', async () => {
      const { code, stderr } = await release(B);

      assert.equal(code, 0, stderr);
      const all = await calls();
      const steps = [
        / pull\b/,
        /^pg_dump /,
        / run .*\bmigrate$/,
        / up .*--wait\b.* back front caddy$/,
        / up .*--wait\b.* worker$/,
        / up --detach --remove-orphans$/,
        /caddy reload/,
        /wget .*\/backend\/health/,
      ];
      const positions = steps.map((step) => all.findIndex((c) => step.test(c)));
      assert.ok(!positions.includes(-1), all.join('\n'));
      assert.deepEqual(
        positions,
        [...positions].sort((a, b) => a - b),
      );
      for (const call of all.filter((c) => c.includes('docker compose'))) {
        assert.ok(call.startsWith(B), call);
      }
    });

    it('Failed migration keeps the old containers', async () => {
      const { code } = await release(B, { FAIL_ON: 'migrate' });

      const all = await calls();
      assert.notEqual(code, 0);
      assert.ok(all.some((c) => c.includes('migrate')));
      assert.ok(!all.some((c) => / up /.test(c)));
    });

    it('Wrong version is a failed release', async () => {
      const { code, stderr } = await release(B, { VERSION: A });

      assert.notEqual(code, 0);
      assert.match(stderr, /another version/);
    });
  });

  describe('Return to the previous version', () => {
    it('Broken version goes back', async () => {
      assert.equal((await sendCommand(A)).code, 0);

      const { code } = await sendCommand(B, {
        FAIL_ON: ' up ',
        FAIL_COMMIT: B,
      });

      const ups = (await calls()).filter((c) => / up /.test(c));
      assert.deepEqual(
        ups.map((c) => c.slice(0, 40)),
        // Three calls for a good release. The first call of B fails.
        [A, A, A, B, A, A, A],
      );
      assert.equal(code, 1);
      assert.equal(await releasedCommit(), A);
    });

    it('First release has no previous version', async () => {
      const { code } = await sendCommand(A, { FAIL_ON: ' up ' });

      assert.equal(code, 1);
      assert.equal(await exists(join(root, 'release')), false);
    });

    it('Closed connection does not stop the release', async () => {
      const gate = spawn('bash', [join(root, 'repo/deploy/gate.sh')], {
        env: { ...process.env, ...env, SSH_ORIGINAL_COMMAND: B },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const end = new Promise((resolve) => gate.once('exit', resolve));
      await new Promise((resolve) => gate.stdout.once('data', resolve));
      gate.stdout.destroy();
      gate.stderr.destroy();
      gate.kill('SIGHUP');

      assert.equal(await end, 0);
      assert.equal(await releasedCommit(), B);
    });

    it('Older commit is a rollback', async () => {
      assert.equal((await sendCommand(B)).code, 0);

      assert.equal((await sendCommand(A)).code, 0);
      assert.equal(await releasedCommit(), A);
    });
  });

  describe('Database copies', () => {
    const copies = async () => (await readdir(join(root, 'backups'))).sort();

    it('Release saves a copy', async () => {
      await release(B);

      const [name, ...others] = await copies();
      assert.match(
        name,
        new RegExp(`^\\d{8}T\\d{6}Z-${B.slice(0, 12)}\\.dump$`),
      );
      assert.deepEqual(others, []);
      const { mode } = await stat(join(root, 'backups', name));
      assert.equal(mode & 0o777, 0o600);
      const dump = (await calls()).find((c) => c.startsWith('pg_dump'));
      assert.ok(!dump.includes(PASSWORD));
    });

    it('Oldest copy goes away', async () => {
      const old = [1, 2, 3, 4, 5].map(
        (n) => `2026010${n}T000000Z-aaaaaaaaaaaa.dump`,
      );
      for (const name of old) await writeFile(join(root, 'backups', name), '');

      await release(B);

      const now = await copies();
      assert.equal(now.length, 5);
      assert.ok(!now.includes(old[0]));
      assert.ok(now.includes(old[1]));
    });

    it('Failed copy stops the release', async () => {
      const { code } = await release(B, { FAIL_PG_DUMP: '1' });

      assert.notEqual(code, 0);
      const all = await calls();
      assert.ok(all.some((c) => c.startsWith('pg_dump')));
      assert.ok(!all.some((c) => c.includes('migrate')));
      assert.deepEqual(await copies(), []);
    });
  });

  describe('Restore of a database copy', () => {
    it('File outside the folder is refused (SEC-03.11)', async () => {
      const { code, stderr } = await run(
        'bash',
        [join(root, 'repo/deploy/restore.sh'), '../secrets/postgres.env'],
        { env },
      );

      assert.equal(code, 2);
      assert.match(stderr, /name of a file/);
      assert.deepEqual(await calls(), []);
    });
  });

  describe('Server setup', () => {
    const DEVELOPER = 'ssh-ed25519 AAAAdeveloper developer@pc';
    let keys;

    beforeEach(async () => {
      env.HOUNDEX_ETC = join(root, 'etc');
      env.HOUNDEX_HOME = join(root, 'home');
      env.HOUNDEX_USER = (await run('id', ['-un'])).stdout.trim();
      await mkdir(join(root, 'etc/ssh'), { recursive: true });
      await mkdir(join(root, 'home/.ssh'), { recursive: true });
      await writeFile(
        join(root, 'etc/ssh/ssh_host_ed25519_key.pub'),
        'ssh-ed25519 AAAAhost root@server\n',
      );
      keys = join(root, 'home/.ssh/authorized_keys');
      await writeFile(keys, `${DEVELOPER}\n`);
    });

    const setup = (key) =>
      run('bash', [join(root, 'repo/deploy/setup.sh')], { env, input: key });

    it('Deploy key has one command (SEC-05.13)', async () => {
      const { code, stderr } = await setup(
        'ssh-ed25519 AAAAk1 github-actions-deploy\r\n',
      );

      assert.equal(code, 0, stderr);
      assert.equal(
        await readFile(keys, 'utf8'),
        `${DEVELOPER}\nrestrict,command="${root}/bin/gate.sh" ssh-ed25519 AAAAk1 github-actions-deploy\n`,
      );
      // The command is there, and a program can start it.
      assert.equal((await stat(join(root, 'bin/gate.sh'))).mode & 0o777, 0o755);
    });

    it('Second run replaces the key', async () => {
      await setup('ssh-ed25519 AAAAk1 github-actions-deploy\n');
      await setup('ssh-ed25519 AAAAk2 github-actions-deploy\n');

      const text = await readFile(keys, 'utf8');
      assert.ok(text.includes('AAAAk2'));
      assert.ok(!text.includes('AAAAk1'));
      assert.ok(text.includes(DEVELOPER));
    });

    it('Output has no secret (SEC-07.1)', async () => {
      const { stdout, stderr } = await setup('ssh-ed25519 AAAAk1 deploy\n');

      assert.match(stdout, /^houndex ssh-ed25519 AAAAhost$/m);
      assert.ok(!`${stdout}${stderr}`.includes(PASSWORD));
    });
  });
});
