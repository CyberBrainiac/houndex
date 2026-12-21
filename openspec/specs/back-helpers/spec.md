# back-helpers

## Purpose

The helpers of the back app that only the back app runs, for example the conversion of outside HTML to plain text.

## Requirements

### Requirement: HTML to plain text

`htmlToText(html)` SHALL return the text of the HTML with a line break after each block element, `- ` before each list item, decoded entities, single spaces in a line, at most one empty line in a row, and no `script` or `style` content. The result SHALL have no HTML tag.

#### Scenario: Blocks and list items become lines

- **WHEN** `htmlToText('<p>Hello&nbsp;team</p><ul><li>Node.js</li><li>SQL</li></ul>')` runs
- **THEN** the result is `Hello team\n- Node.js\n- SQL`

#### Scenario: Script and tags are removed

- **WHEN** `htmlToText('<div>Hi<script>alert(1)</script><img src=x onerror=alert(2)></div>')` runs
- **THEN** the result is `Hi`

#### Scenario: Empty lines are collapsed

- **WHEN** `htmlToText('<p>A</p><p></p><p></p><p>B</p>')` runs
- **THEN** the result is `A\n\nB`
