import type { Vacancy } from '@repo/shared';
import { load } from 'cheerio';
import { digestEmail } from './digest-template.js';

// Unit tests of the changes 261226-1415 and 261226-1416. Names come from
// openspec/specs/email-digest/spec.md.

const APP = 'https://app.example';
const T1 = '5f0c6a52-6c0e-4b5e-9d57-3f1f0b7a1c11';

const V2: Vacancy = {
  id: 2,
  title: 'Node.js Developer',
  companyName: null,
  salary: { min: 2000, max: 3000, currency: 'USD', period: 'month' },
  cities: ['Kyiv'],
  remote: false,
  keywords: ['node.js'],
  sources: [{ site: 'dou', url: 'https://jobs.dou.ua/vacancies/2/' }],
  publishedAt: '2026-12-26T08:00:00.000Z',
  lastCheckedAt: '2026-12-26T08:00:00.000Z',
  closed: false,
  status: 'new',
};

function email(vacancies: Vacancy[], total = vacancies.length) {
  return digestEmail({
    vacancies,
    total,
    appOrigin: APP,
    digestId: T1,
  });
}

function many(count: number, fields: Partial<Vacancy> = {}): Vacancy[] {
  return Array.from({ length: count }, (_, index) => ({
    ...V2,
    ...fields,
    id: index + 1,
  }));
}

describe('Content of the digest email', () => {
  it('Email with 1 vacancy', () => {
    const { subject, html, text } = email([V2]);

    expect(subject).toBe('1 new vacancy on Houndex');
    const page = load(html);
    for (const part of [
      'Node.js Developer',
      'Company not shown',
      '2000–3000 USD',
      'Kyiv',
      'Open on DOU',
    ]) {
      expect(page('body').text()).toContain(part);
      expect(text).toContain(part);
    }
    const links = page('a')
      .toArray()
      .map((link) => page(link).attr('href'));
    expect(links).toEqual(
      expect.arrayContaining([
        `${APP}/vacancies/2`,
        `${APP}/vacancies?status=new`,
        `${APP}/settings/notifications`,
      ]),
    );
  });

  it('Email with more than 20 vacancies', () => {
    const { subject, html, text } = email(many(20), 31);

    expect(subject).toBe('31 new vacancies on Houndex');
    expect(html).toContain('And 11 more.');
    expect(text).toContain('And 11 more.');
  });

  it('HTML in a title is text (SEC-05.8)', () => {
    const title = '<img src=x onerror=alert(1)> "Dev" & Co';

    const page = load(email([{ ...V2, title }]).html);

    expect(page('img')).toHaveLength(0);
    expect(page(`a[href="${APP}/vacancies/2"]`).text()).toBe(title);
  });

  it('Unsafe address of a site has no link', () => {
    const { html, text } = email([
      { ...V2, sources: [{ site: 'dou', url: 'javascript:alert(1)' }] },
    ]);

    expect(html).not.toContain('javascript:');
    expect(text).not.toContain('javascript:');
  });

  it('Long digest stays below the limit of Gmail', () => {
    const long = 'Ж'.repeat(200);
    const { html } = email(
      many(20, {
        title: long,
        companyName: long,
        sources: ['dou', 'djinni', 'happymonday'].map((site) => ({
          site,
          url: `https://example.com/${'a'.repeat(200)}`,
        })),
      }),
      99,
    );

    expect(Buffer.byteLength(html)).toBeLessThan(100_000);
  });
});

describe('Unsubscribe link in the email', () => {
  it('Footer has the link', () => {
    const { html, text } = email([V2]);

    const address = `${APP}/unsubscribe?token=${T1}`;
    expect(load(html)(`a[href="${address}"]`).text()).toBe('Unsubscribe');
    expect(text).toContain(address);
  });
});
