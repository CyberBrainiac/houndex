import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

// Tests of the GitHub workflows (openspec change 261226-1421). Names come from
// openspec/changes/261226-1421-publish-images/specs/container-images/spec.md.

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
