import type { PrismaService } from '../common/database/prisma.service.js';
import { SiteQueryService } from './site-query.service.js';
import { SiteQueryError } from './site-query.types.js';
import type { SiteQueryDraft } from './site-query.types.js';

// Unit tests of change 261217-1324. Names come from
// openspec/changes/261217-1324-site-queries/specs/site-query/spec.md.

const draft: SiteQueryDraft = {
  site: 'dou',
  keyword: '  Node.JS ',
  filters: [{ name: 'Exp', value: '1-3' }],
};
const normal: SiteQueryDraft = {
  site: 'dou',
  keyword: 'node.js',
  filters: [{ name: 'exp', value: '1-3' }],
};

// normalize() and hashOf() send no query.
const service = new SiteQueryService({} as PrismaService);

/** The error that `run` throws. */
function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('No error was thrown');
}

describe('Normalized site query', () => {
  it('Case and spaces are normalized', () => {
    expect(service.normalize(draft)).toEqual(normal);
  });

  it('Filter order and repeats are normalized', () => {
    const result = service.normalize({
      site: 'dou',
      keyword: 'qa',
      filters: [
        { name: 'b', value: 'x' },
        { name: 'a', value: 'y' },
        { name: 'B', value: 'X' },
      ],
    });

    expect(result.filters).toEqual([
      { name: 'a', value: 'y' },
      { name: 'b', value: 'x' },
    ]);
  });

  it('Long keyword is refused', () => {
    const error = thrown(() =>
      service.normalize({ site: 'dou', keyword: 'k'.repeat(61), filters: [] }),
    );

    expect(error).toBeInstanceOf(SiteQueryError);
    expect((error as SiteQueryError).message).toContain('keyword');
    expect((error as SiteQueryError).message).not.toContain('kkk');
  });

  it('Wrong filter name is refused', () => {
    const error = thrown(() =>
      service.normalize({
        site: 'dou',
        keyword: 'qa',
        filters: [{ name: 'exp level', value: '1-3' }],
      }),
    );

    expect(error).toBeInstanceOf(SiteQueryError);
    expect((error as SiteQueryError).message).toContain('filters');
  });

  it('Too many filters are refused', () => {
    const filters = Array.from({ length: 11 }, (_, i) => ({
      name: `f${i}`,
      value: 'x',
    }));

    const error = thrown(() =>
      service.normalize({ site: 'dou', keyword: 'qa', filters }),
    );

    expect(error).toBeInstanceOf(SiteQueryError);
    expect((error as SiteQueryError).message).toContain('filters');
  });
});

describe('Site query hash', () => {
  it('Equal drafts have one hash', () => {
    const first = service.hashOf(service.normalize(draft));
    const second = service.hashOf(service.normalize(normal));

    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toBe(first);
  });
});
