#!/usr/bin/env node
// Builds the three images of the server (openspec change 261226-1420, SC12).
// Usage: pnpm docker:build   (it runs from the repository root)

import { spawnSync } from 'node:child_process';

// Next.js puts the address into the browser code, so the front image is for this one address.
const API_URL = 'https://houndex.online/backend';

const IMAGES = [
  ['template-back', '--file', 'apps/back/Dockerfile'],
  ['template-migrate', '--file', 'apps/back/Dockerfile', '--target', 'migrate'],
  [
    'template-front',
    '--file',
    'apps/front/Dockerfile',
    '--build-arg',
    `NEXT_PUBLIC_API_URL=${API_URL}`,
  ],
];

for (const [tag, ...args] of IMAGES) {
  console.log(`Build ${tag}`);
  const { status, error } = spawnSync(
    'docker',
    ['build', '--tag', tag, ...args, '.'],
    { stdio: 'inherit' },
  );
  if (error) console.error(error.message);
  if (status !== 0) process.exit(1);
}
