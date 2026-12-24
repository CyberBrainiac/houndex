import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// Tests of the changes 261208-1525, 261223-1016, 261223-1038 and 261224-1117. Names come from
// openspec/specs/repo-config/spec.md.

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFile(join(REPO, file), 'utf8');

/** The key = value pairs of each section of an .editorconfig text. */
function sections(text) {
  const result = { '': {} };
  let current = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) continue;
    const header = /^\[(.+)\]$/.exec(line);
    if (header) {
      current = header[1];
      result[current] = {};
      continue;
    }
    const [key, ...value] = line.split('=');
    result[current][key.trim()] = value.join('=').trim();
  }
  return result;
}

describe('Editor settings', () => {
  it('Editor line ends agree with Git', async () => {
    const editor = sections(await read('.editorconfig'));
    const git = await read('.gitattributes');

    assert.equal(editor['*'].end_of_line, 'lf');
    assert.match(git, /\beol=lf\b/);
  });

  it('Editor indent agrees with Prettier', async () => {
    const editor = sections(await read('.editorconfig'));

    assert.equal(editor['*'].indent_style, 'space');
    assert.equal(editor['*'].indent_size, '2');
    for (const file of ['.prettierrc', 'apps/back/.prettierrc']) {
      const prettier = JSON.parse(await read(file));
      assert.notEqual(prettier.useTabs, true, file);
      assert.ok([undefined, 2].includes(prettier.tabWidth), file);
    }
    for (const section of Object.values(editor)) {
      assert.equal(section.max_line_length, undefined);
    }
  });

  it('Markdown keeps the spaces at the end of a line', async () => {
    const editor = sections(await read('.editorconfig'));

    assert.equal(editor['*.md'].trim_trailing_whitespace, 'false');
  });
});

/** The variable names of an .env.example text, with the names in comments (`# PORT=3000`). */
function envNames(text) {
  return [...text.matchAll(/^(?:# )?([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]);
}

describe('Env variables of the dev task', () => {
  it('Dev task passes the variables of both apps', async () => {
    const { tasks } = JSON.parse(await read('turbo.json'));
    const names = [
      ...envNames(await read('apps/back/.env.example')),
      ...envNames(await read('apps/front/.env.example')),
    ].filter((name) => !name.startsWith('NEXT_PUBLIC_'));

    assert.ok(names.includes('DATABASE_URL'));
    for (const name of names) {
      assert.ok(tasks.dev.passThroughEnv?.includes(name), name);
    }
  });
});

describe('Env files in the build cache', () => {
  it('Build task reads the env files', async () => {
    const { tasks } = JSON.parse(await read('turbo.json'));

    assert.ok(tasks.build.inputs?.includes('$TURBO_DEFAULT$'));
    assert.ok(tasks.build.inputs?.includes('.env*'));
  });
});

describe('Start order of the dev task', () => {
  it('Front dev task waits for the back app', async () => {
    const { tasks } = JSON.parse(await read('apps/front/turbo.json'));
    const { scripts } = JSON.parse(await read('apps/front/package.json'));

    assert.ok(tasks.dev.dependsOn.includes('^build'));
    assert.ok(tasks.dev.dependsOn.includes('wait:back'));
    assert.match(scripts['wait:back'], /scripts\/wait-for-back\.mjs/);
    assert.doesNotMatch(scripts.dev, /wait/);
  });
});
