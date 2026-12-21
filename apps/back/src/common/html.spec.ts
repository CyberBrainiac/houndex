import { htmlToText } from './html.js';

// Unit tests of change 261217-1338. Names come from
// openspec/changes/261217-1338-happymonday-adapter/specs/back-helpers/spec.md.

describe('HTML to plain text', () => {
  it('Blocks and list items become lines', () => {
    expect(
      htmlToText('<p>Hello&nbsp;team</p><ul><li>Node.js</li><li>SQL</li></ul>'),
    ).toBe('Hello team\n- Node.js\n- SQL');
  });

  it('Script and tags are removed', () => {
    expect(
      htmlToText(
        '<div>Hi<script>alert(1)</script><img src=x onerror=alert(2)></div>',
      ),
    ).toBe('Hi');
  });

  it('Empty lines are collapsed', () => {
    expect(htmlToText('<p>A</p><p></p><p></p><p>B</p>')).toBe('A\n\nB');
  });
});
