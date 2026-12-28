import { contentHash } from './content-hash.js';
import { draftA } from './test-utils.js';

// Unit tests of change 261217-1337. Names come from
// openspec/changes/261217-1337-vacancy-ingest/specs/vacancy-ingest/spec.md.

describe('Content hash', () => {
  it('Date does not change the hash', () => {
    const other = draftA({
      updatedAt: new Date('2026-12-17T08:00:00Z'),
      raw: { id: 'a', views: 10 },
    });

    expect(contentHash(draftA())).toMatch(/^[0-9a-f]{64}$/);
    expect(contentHash(other)).toBe(contentHash(draftA()));
  });

  it('Salary changes the hash', () => {
    const paid = draftA({
      salary: { min: 3000, max: 4000, currency: 'USD', period: 'month' },
    });
    // The same salary with its keys in another order (VI6).
    const sameSalary = draftA({
      salary: { period: 'month', currency: 'USD', max: 4000, min: 3000 },
    });

    expect(contentHash(paid)).not.toBe(contentHash(draftA()));
    expect(contentHash(sameSalary)).toBe(contentHash(paid));
  });
});
