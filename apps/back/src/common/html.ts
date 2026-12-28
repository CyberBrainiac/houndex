import { collapseSpaces } from '@repo/shared';
// The slim entry parses with htmlparser2 and has no network code (`fromURL()` of the main
// entry): each outbound request goes through safeFetch() (SEC-08.1).
import { load } from 'cheerio/slim';

// Plain text of outside HTML (openspec change 261217-1338, HM6).

/** The elements that end a line. The spec names p, div, li, h1–h6 and tr; the others also hold text. */
const LINE_END = new Set([
  'p',
  'div',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'tr',
  'section',
  'article',
  'blockquote',
  'pre',
  'dt',
  'dd',
]);

/** The cells of a table row: a space keeps their words apart. */
const CELL = new Set(['td', 'th']);

/** The lines with single spaces and at most one empty line in a row. */
function cleanLines(text: string): string {
  const lines: string[] = [];
  for (const raw of text.split('\n')) {
    const line = collapseSpaces(raw).trim();
    if (line === '' && lines.at(-1) === '') continue;
    lines.push(line);
  }
  return lines.join('\n').trim();
}

/**
 * The text of the HTML: a line break after each block element, `- ` before each list item,
 * decoded entities, single spaces, at most one empty line in a row, no `script` or `style`.
 */
export function htmlToText(html: string): string {
  const $ = load(html);
  const top = $.root().contents().toArray();
  type HtmlNode = (typeof top)[number];
  const parts: string[] = [];

  // A script, a style, a comment or a doctype is not a text node and not a tag: it is skipped.
  const walk = (nodes: readonly HtmlNode[]): void => {
    for (const node of nodes) {
      if (node.type === 'text') {
        // A line break of the source is a space: only the elements make lines.
        parts.push(collapseSpaces(node.data));
        continue;
      }
      if (node.type !== 'tag') continue;
      if (node.name === 'br') {
        parts.push('\n');
        continue;
      }
      if (node.name === 'li') parts.push('- ');
      walk(node.children);
      if (LINE_END.has(node.name)) parts.push('\n');
      else if (CELL.has(node.name)) parts.push(' ');
    }
  };

  walk(top);
  return cleanLines(parts.join(''));
}
