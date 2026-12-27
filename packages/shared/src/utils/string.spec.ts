import { collapseSpaces, escapeHtml } from './string.js';

// Unit tests of the changes 261217-1324 (SQ8) and 261226-1415 (ED8). Names come from
// openspec/specs/shared-helpers/spec.md.

describe('Collapse spaces', () => {
  it('Runs of spaces become one space', () => {
    expect(collapseSpaces('Node.js \t\n  developer')).toBe('Node.js developer');
  });

  it('Edge spaces stay', () => {
    expect(collapseSpaces('  qa  ')).toBe(' qa ');
  });
});

describe('Escaped HTML', () => {
  it('Special characters are escaped', () => {
    const text = `<a href="x">Tom's & Co</a>`;

    const result = escapeHtml(text);

    expect(result).not.toMatch(/[<>"']/);
    // An HTML parser reads a numeric character reference as its character.
    const parsed = result.replace(/&#(\d+);/g, (_, code) =>
      String.fromCharCode(Number(code)),
    );
    expect(parsed).toBe(text);
  });

  it('Other characters stay', () => {
    expect(escapeHtml('Розробник C++ 🚀')).toBe('Розробник C++ 🚀');
  });
});
