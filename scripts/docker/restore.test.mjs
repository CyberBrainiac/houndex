import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

// Tests of deploy/restore.sh with a real PostgreSQL (openspec change 261226-1422). Names come from
// openspec/changes/261226-1422-release-scripts/specs/release/spec.md.
// The container has PostgreSQL, its programs and Bash, as the server does.

const run = promisify(execFile);
const docker = (...args) => run('docker', args, { timeout: 60_000 });
const DEPLOY = fileURLToPath(new URL('../../deploy', import.meta.url));
const IMAGE =
  'postgres:18@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579';

const hasDocker = await docker('version')
  .then(() => true)
  .catch(() => false);
const skip = hasDocker ? false : 'docker is not installed';

// As on the server: the role owns the database and is no superuser.
const SETUP = `
set -e
mkdir -p /srv/houndex/secrets /srv/houndex/backups
printf 'POSTGRES_USER=houndex\\nPOSTGRES_DB=houndex\\nPOSTGRES_PASSWORD=test\\n' > /srv/houndex/secrets/postgres.env
printf '%s\\n' ${'1'.repeat(40)} > /srv/houndex/release
printf '#!/bin/sh\\necho "$*" >> /tmp/calls\\n' > /usr/local/bin/docker
chmod +x /usr/local/bin/docker
psql -U postgres -c "CREATE ROLE houndex LOGIN PASSWORD 'test'"
psql -U postgres -c 'CREATE DATABASE houndex OWNER houndex'
`;

// pg-boss has its jobs in a partitioned table: `pg_restore --clean` fails on it.
const DATA = `
DROP SCHEMA IF EXISTS pgboss CASCADE;
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
CREATE TABLE site_query (id int PRIMARY KEY, keyword text);
INSERT INTO site_query VALUES (1, 'react'), (2, 'qa');
CREATE SCHEMA pgboss;
CREATE TABLE pgboss.queue (name text PRIMARY KEY);
INSERT INTO pgboss.queue VALUES ('scrape-cycle');
CREATE TABLE pgboss.job (name text NOT NULL REFERENCES pgboss.queue, id int NOT NULL, PRIMARY KEY (name, id)) PARTITION BY LIST (name);
CREATE TABLE pgboss.job_1 PARTITION OF pgboss.job FOR VALUES IN ('scrape-cycle');
INSERT INTO pgboss.job VALUES ('scrape-cycle', 1);
`;

describe('Restore of a database copy', { skip }, () => {
  let id;
  const bash = (script) => docker('exec', id, 'bash', '-c', script);
  const sql = async (text) => {
    const args = ['-h', '127.0.0.1', '-U', 'houndex', '-d', 'houndex'];
    const { stdout } = await docker(
      'exec',
      id,
      'psql',
      ...args,
      '-v',
      'ON_ERROR_STOP=1',
      '-qAtc',
      text,
    );
    return stdout.trim();
  };
  const restore = (name) => bash(`/srv/houndex/repo/deploy/restore.sh ${name}`);

  before(async () => {
    const { stdout } = await docker(
      'run',
      '--detach',
      '--env',
      'POSTGRES_HOST_AUTH_METHOD=trust',
      '--volume',
      `${DEPLOY}:/srv/houndex/repo/deploy:ro`,
      IMAGE,
    );
    id = stdout.trim();
    // With -h: the temporary server of the first start listens only on the socket.
    await bash(
      'for i in $(seq 60); do pg_isready -q -h 127.0.0.1 && exit 0; sleep 0.5; done; exit 1',
    );
    await bash(SETUP);
  });

  after(() => docker('rm', '--force', '--volumes', id));

  beforeEach(async () => {
    await sql(DATA);
    await bash(
      'rm -f /srv/houndex/backups/*; cd /srv/houndex/backups; pg_dump -h 127.0.0.1 -U houndex --format=custom --file=good.dump houndex; head -c $(($(stat -c %s good.dump) / 2)) good.dump > half.dump',
    );
    await sql(
      'CREATE TABLE new_table (id int); DELETE FROM site_query WHERE id = 1',
    );
  });

  it('Restore brings the old data back', async () => {
    await restore('good.dump');

    assert.equal(await sql('SELECT count(*) FROM site_query'), '2');
    assert.equal(await sql("SELECT to_regclass('public.new_table')"), '');
    assert.equal(await sql('SELECT name FROM pgboss.queue'), 'scrape-cycle');
    assert.equal(await sql('SELECT count(*) FROM pgboss.job'), '1');
    // The copy of the data of now, and the calls of docker.
    const { stdout } = await bash('ls /srv/houndex/backups; cat /tmp/calls');
    assert.match(stdout, /Z-before-restore\.dump/);
    assert.match(stdout, /stop back worker/);
  });

  it('Broken file changes nothing', async () => {
    await assert.rejects(
      restore('half.dump'),
      /The restore failed\. The database has the same data/,
    );

    assert.equal(await sql('SELECT count(*) FROM site_query'), '1');
    assert.equal(
      await sql("SELECT to_regclass('public.new_table')"),
      'new_table',
    );
    assert.equal(await sql('SELECT name FROM pgboss.queue'), 'scrape-cycle');
  });
});
