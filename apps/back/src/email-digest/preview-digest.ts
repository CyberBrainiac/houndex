import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Logger } from '@nestjs/common';
import type { Vacancy } from '@repo/shared';
import { digestEmail } from './digest-template.js';

// Writes the digest email with example data to a file: `pnpm --filter back email:preview`
// (openspec change 261226-1415, ED11). It reads no database and sends nothing.

/** `apps/back/email-preview/`: the path is the same from `src/` and from `dist/`. */
const FOLDER = new URL('../../email-preview/', import.meta.url);

const base: Vacancy = {
  id: 101,
  title: 'Middle Node.js Developer',
  companyName: 'Example Company',
  salary: { min: 2000, max: 3000, currency: 'USD', period: 'month' },
  cities: ['Kyiv'],
  remote: true,
  keywords: ['node.js'],
  sources: [
    { site: 'dou', url: 'https://jobs.dou.ua/' },
    { site: 'djinni', url: 'https://djinni.co/jobs/' },
  ],
  publishedAt: '2026-12-26T08:00:00.000Z',
  lastCheckedAt: '2026-12-26T16:00:00.000Z',
  closed: false,
  status: 'new',
};

const vacancies: Vacancy[] = [
  base,
  {
    ...base,
    id: 102,
    // HTML in a title must show as text.
    title: '<b>TypeScript</b> "Engineer"',
    companyName: null,
    salary: null,
    cities: [],
    sources: [{ site: 'djinni', url: 'https://djinni.co/jobs/' }],
  },
  {
    ...base,
    id: 103,
    title: 'Розробник NestJS (бекенд)',
    companyName: 'Приклад & Партнери',
    salary: { min: 1800, max: null, currency: 'USD', period: 'month' },
    cities: ['Lviv'],
    remote: false,
    sources: [{ site: 'happymonday', url: 'https://happymonday.ua/' }],
  },
];

const { html, text } = digestEmail({
  vacancies,
  total: 14,
  appOrigin: 'http://localhost:3001',
  digestId: '00000000-0000-4000-8000-000000000000',
});
mkdirSync(FOLDER, { recursive: true });
writeFileSync(new URL('digest.html', FOLDER), html);
writeFileSync(new URL('digest.txt', FOLDER), text);
Logger.log(
  `Open ${fileURLToPath(new URL('digest.html', FOLDER))} in a browser`,
  'EmailPreview',
);
