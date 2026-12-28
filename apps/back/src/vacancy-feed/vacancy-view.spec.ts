import { toVacancy } from './vacancy-view.js';
import type { PostingRow, VacancyRow } from './vacancy-view.js';

// Unit test of change 261223-0917. Names come from
// openspec/changes/261223-0917-vacancy-feed-api/specs/vacancy-feed/spec.md.

function posting(fields: Partial<PostingRow>): PostingRow {
  return {
    id: 1,
    site: 'dou',
    url: 'https://jobs.dou.ua/vacancies/1/',
    title: 'React developer',
    companyName: 'Acme',
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    salaryPeriod: null,
    cities: [],
    remote: null,
    status: 'active',
    publishedAt: new Date('2026-12-20T10:00:00Z'),
    ...fields,
  };
}

function vacancy(postings: PostingRow[]): VacancyRow {
  return {
    id: 7,
    lastSeenAt: new Date('2026-12-23T08:00:00Z'),
    postings,
    statuses: [],
  };
}

const salary = {
  salaryMin: 2000,
  salaryMax: 3000,
  salaryCurrency: 'USD',
  salaryPeriod: 'month',
};

describe('Main posting of a vacancy', () => {
  it('Posting with a salary is the main posting', () => {
    const djinni = posting({
      id: 1,
      site: 'djinni',
      url: 'https://djinni.co/jobs/1/',
      title: 'React dev',
      publishedAt: new Date('2026-12-22T10:00:00Z'),
    });
    const dou = posting({
      id: 2,
      ...salary,
      cities: ['Київ'],
      remote: true,
      publishedAt: new Date('2026-12-21T10:00:00Z'),
    });

    const result = toVacancy(vacancy([djinni, dou]), []);

    expect(result).toEqual({
      id: 7,
      title: 'React developer',
      companyName: 'Acme',
      salary: { min: 2000, max: 3000, currency: 'USD', period: 'month' },
      cities: ['Київ'],
      remote: true,
      keywords: [],
      sources: [
        { site: 'dou', url: dou.url },
        { site: 'djinni', url: djinni.url },
      ],
      publishedAt: '2026-12-21T10:00:00.000Z',
      lastCheckedAt: '2026-12-23T08:00:00.000Z',
      closed: false,
      status: 'new',
    });
  });

  it('Active posting comes before a closed posting', () => {
    const closed = posting({ id: 1, status: 'closed', ...salary });
    const active = posting({ id: 2 });

    const result = toVacancy(vacancy([closed, active]), []);

    expect(result.salary).toBeNull();
    expect(result.closed).toBe(false);
    // The 2 postings are of one site: `sources` has the first one.
    expect(result.sources).toHaveLength(1);
    expect(toVacancy(vacancy([closed]), []).closed).toBe(true);
  });

  it('Latest posting and then the lowest ID comes first', () => {
    const old = posting({ id: 1, title: 'Old' });
    const late = {
      publishedAt: new Date('2026-12-21T10:00:00Z'),
    };
    const second = posting({ id: 3, title: 'Second', ...late });
    const first = posting({ id: 2, title: 'First', ...late });

    const result = toVacancy(vacancy([old, second, first]), []);

    expect(result.title).toBe('First');
  });
});
