import { collapseSpaces } from './string.js';

// Unit tests of change 261217-1324 (SQ8). Names come from
// openspec/changes/261217-1324-site-queries/specs/shared-helpers/spec.md.

describe('Collapse spaces', () => {
  it('Runs of spaces become one space', () => {
    expect(collapseSpaces('Node.js \t\n  developer')).toBe('Node.js developer');
  });

  it('Edge spaces stay', () => {
    expect(collapseSpaces('  qa  ')).toBe(' qa ');
  });
});
