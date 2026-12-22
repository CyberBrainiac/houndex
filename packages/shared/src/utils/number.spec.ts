import { parseId } from '../index.js';

// Unit tests of change 261222-0652. Names come from
// openspec/specs/shared-helpers/spec.md.

describe('ID from a text', () => {
  it('Digits become an ID', () => {
    expect(parseId('42')).toBe(42);
    expect(parseId('2147483647')).toBe(2147483647);
  });

  it('Wrong ID gives null', () => {
    const wrong = ['', '0', '-1', '1.5', '1e3', ' 1', 'abc', '2147483648'];
    for (const text of wrong) {
      expect(parseId(text)).toBeNull();
    }
  });
});
