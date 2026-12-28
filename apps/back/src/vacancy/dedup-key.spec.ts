import { dedupKey } from './dedup-key.js';
import { draftA } from './test-utils.js';

// Unit tests of change 261217-1354. Names come from
// openspec/changes/261217-1354-cross-site-dedup/specs/vacancy-ingest/spec.md.
// The rows of design.md §2 are the drafts of these scenarios.

describe('Dedup key', () => {
  it('Legal form and quotes do not change the key', () => {
    const title = 'Senior Node.js Developer';

    const tov = dedupKey(draftA({ companyName: 'ТОВ «Acme»', title }));
    const llc = dedupKey(draftA({ companyName: 'Acme, LLC', title }));

    expect(tov).toBe('named:acme|senior node.js developer');
    expect(llc).toBe('named:acme|senior node.js developer');
    // The rows of design.md §2: two spaces and another case in the title.
    expect(
      dedupKey(
        draftA({
          companyName: 'ТОВ «Acme»',
          title: 'Senior  Node.js Developer',
        }),
      ),
    ).toBe('named:acme|senior node.js developer');
    expect(
      dedupKey(
        draftA({ companyName: 'Acme, LLC', title: 'Senior Node.js developer' }),
      ),
    ).toBe('named:acme|senior node.js developer');
  });

  it('Ukrainian quotes do not change the key', () => {
    const key = dedupKey(
      draftA({ companyName: 'ТОВ „Acme“', title: 'Senior Node.js Developer' }),
    );

    expect(key).toBe('named:acme|senior node.js developer');
  });

  it('Anonymous key has the Kyiv date', () => {
    const key = dedupKey(
      draftA({
        companyName: null,
        title: 'QA Engineer',
        publishedAt: new Date('2026-12-16T23:30:00Z'),
      }),
    );

    expect(key).toBe('anon:qa engineer|2026-12-17');
  });

  it('Company of only a legal form is anonymous', () => {
    const key = dedupKey(
      draftA({
        companyName: 'LLC',
        title: 'QA Engineer',
        publishedAt: new Date('2026-12-16T10:00:00Z'),
      }),
    );

    expect(key).toBe('anon:qa engineer|2026-12-16');
  });

  it('Long key is cut to the column size', () => {
    const key = dedupKey(
      draftA({ companyName: 'Acme', title: 'İ'.repeat(300) }),
    );

    expect(key.startsWith('named:acme|')).toBe(true);
    expect(Array.from(key)).toHaveLength(520);
  });
});
