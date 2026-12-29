import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

// Tests of the GitHub workflows (openspec changes 261226-1421, 261226-1423 and 261229-1510).
// Names come from openspec/changes/261226-1421-publish-images/specs/container-images/spec.md,
// openspec/changes/261226-1423-deploy-workflow/specs/release/spec.md and
// openspec/specs/scrape-watch/spec.md.

/** The text of a workflow with no comment lines. */
async function workflow(name) {
  const url = new URL(`../.github/workflows/${name}`, import.meta.url);
  const text = await readFile(url, 'utf8');
  return text
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line))
    .join('\n');
}

/** The lines below `key:` with a bigger indent than `key`, or `undefined` with no such key. */
function block(text, key) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trimStart() === `${key}:`);
  if (start === -1) return undefined;
  const indent = (line) => line.length - line.trimStart().length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(
    (line) => line.trim() !== '' && indent(line) <= indent(lines[start]),
  );
  return rest.slice(0, end === -1 ? undefined : end).join('\n');
}

/** The names of the jobs of a workflow. */
function jobNames(text) {
  return [...block(text, 'jobs').matchAll(/^ {2}([\w-]+):$/gm)].map(
    (match) => match[1],
  );
}

const ci = await workflow('ci.yml');
const job = (name) => block(block(ci, 'jobs'), name) ?? '';

describe('Published images', () => {
  it('Images come only from main', () => {
    const images = job('images');

    assert.match(
      images,
      /^ {4}if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'$/m,
    );
    assert.match(images, /^ {4}needs: \[checks, journey, secrets\]$/m);
  });

  it('Tests run before the push', () => {
    const images = job('images');
    const build = images.indexOf('pnpm docker:build');
    const test = images.indexOf('pnpm test:docker');
    const push = images.indexOf('docker push');

    assert.ok(build > -1);
    assert.ok(test > build);
    assert.ok(push > test);
  });

  it('Tag is the commit', () => {
    const pushes = job('images').match(/docker push .*/g) ?? [];
    const apps = /for app in ([\w ]+); do/.exec(job('images'))?.[1].split(' ');

    // One line in a loop over the three apps.
    assert.deepEqual(pushes, [
      'docker push "ghcr.io/cyberbrainiac/houndex-$app:$GITHUB_SHA"',
    ]);
    assert.deepEqual(apps, ['back', 'front', 'migrate']);
    assert.doesNotMatch(ci, /:latest\b/);
  });

  it('Only one job can publish (SEC-06.8)', () => {
    const publishers = jobNames(ci).filter((name) =>
      job(name).includes('packages: write'),
    );

    assert.deepEqual(publishers, ['images']);
    assert.doesNotMatch(ci.slice(0, ci.indexOf('\njobs:')), /: write/);
  });
});

describe('CI runs of main', () => {
  it('Only runs of a pull request are cancelled', () => {
    assert.match(
      block(ci, 'concurrency'),
      /cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}$/m,
    );
  });
});

const deploy = await workflow('deploy.yml');
/** The text of each step of `deploy.yml`. */
const steps = (block(deploy, 'steps') ?? '').split(/^ {6}- /m).slice(1);

describe('Release after a merge', () => {
  it('Release needs the images', () => {
    assert.match(job('deploy'), /^ {4}needs: images$/m);
    assert.match(
      job('deploy'),
      /gh workflow run deploy\.yml .*--ref main .*commit=\$GITHUB_SHA/,
    );
  });

  it('Variable turns the release off', () => {
    assert.match(job('deploy'), /^ {4}if: vars\.DEPLOY_ENABLED == 'true'$/m);
  });

  it('Release job has one permission (SEC-06.8)', () => {
    assert.equal(block(job('deploy'), 'permissions')?.trim(), 'actions: write');
  });
});

describe('Release by hand', () => {
  it(
    'Wrong commit stops before the connection',
    { skip: process.platform === 'win32' ? 'the step needs Bash' : false },
    async () => {
      const script = steps[0].slice(
        steps[0].indexOf('run: |') + 'run: |'.length,
      );
      /** The exit code of the first step with this commit. */
      const codeFor = (commit) =>
        new Promise((resolve) =>
          execFile(
            'bash',
            ['-e', '-c', script],
            { env: { PATH: process.env.PATH, COMMIT: commit } },
            (error) => resolve(error ? error.code : 0),
          ),
        );

      for (const commit of ['', 'main', 'a'.repeat(39)]) {
        assert.equal(await codeFor(commit), 1, commit);
      }
      assert.equal(await codeFor('a'.repeat(40)), 0);
      assert.ok(!steps[0].includes('ssh'));
    },
  );

  it('Running release is not cancelled', () => {
    const concurrency = block(deploy, 'concurrency') ?? '';

    assert.match(concurrency, /group: deploy-production$/m);
    assert.match(concurrency, /cancel-in-progress: false$/m);
  });

  it('Public address is checked last', () => {
    const last = steps.at(-1) ?? '';

    assert.match(last, /https:\/\/houndex\.online\/backend\/health/);
    assert.match(last, /"\$version" == "\$COMMIT"/);
  });
});

describe('Safe connection to the server', () => {
  it('Secrets come from the environment (SEC-07.1)', () => {
    assert.match(deploy, /^ {4}environment: production$/m);
    for (const name of ['HOST', 'PORT', 'SSH_KEY', 'KNOWN_HOSTS']) {
      assert.ok(deploy.includes(`secrets.DEPLOY_${name}`), name);
    }
    assert.doesNotMatch(deploy, /\d+\.\d+\.\d+\.\d+/);
  });

  it('Other host key is refused', () => {
    assert.match(deploy, /StrictHostKeyChecking=yes/);
    assert.match(deploy, /HostKeyAlias=houndex/);
  });

  it('Workflow uses no action (SEC-06.8)', () => {
    assert.match(deploy, /^permissions: \{\}$/m);
    assert.doesNotMatch(deploy, /uses:/);
    assert.doesNotMatch(deploy, /: write/);
  });
});

const watch = await workflow('scrape-watch.yml');

describe('Scheduled check of the scraper', () => {
  it('Workflow runs after each cycle', () => {
    const events = [...block(watch, 'on').matchAll(/^ {2}(\w+):/gm)].map(
      (match) => match[1],
    );

    assert.deepEqual(events, ['schedule', 'workflow_dispatch']);
    assert.deepEqual(watch.match(/cron: .*/g), ["cron: '17 9,17 * * *'"]);
  });

  it('Bad answer fails the workflow', () => {
    const step = block(watch, 'steps') ?? '';

    assert.match(step, /\bcurl\b/);
    assert.match(step, /--fail\b/);
    assert.match(step, /--retry 3\b/);
    assert.match(step, /https:\/\/houndex\.online\/backend\/health\/scrape/);
  });

  it('Workflow has no rights (SEC-06.8)', () => {
    assert.match(watch, /^permissions: \{\}$/m);
    assert.doesNotMatch(watch, /secrets\.|uses:/);
  });
});
