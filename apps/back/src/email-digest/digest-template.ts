import {
  escapeHtml,
  placeText,
  safeHttpUrl,
  salaryText,
  siteName,
} from '@repo/shared';
import type { Vacancy } from '@repo/shared';
import type { EmailMessage } from '../common/email/email-sender.js';

// The digest email as HTML and as plain text (openspec change 261226-1415, ED8, ED9, design.md §4).
// Mail programs read only simple HTML: tables, and styles in the attributes. The colors are the
// light theme of docs/design-system/tokens.json.

export interface DigestContent {
  /** 20 at most. */
  readonly vacancies: readonly Vacancy[];
  /** The number of all new vacancies. */
  readonly total: number;
  /** The origin of the front app, for example `https://houndex.online`. */
  readonly appOrigin: string;
  /** The unsubscribe token (openspec change 261226-1416, UN1). */
  readonly digestId: string;
}

const COLORS = {
  background: '#ffffff',
  surface: '#f8f2e4',
  line: '#dccfb2',
  foreground: '#1f1a17',
  muted: '#6f5644',
  action: '#1f1a17',
  onAction: '#f8f2e4',
} as const;
const FONT = 'font-family:Arial,sans-serif';
const SMALL = `font-size:14px;line-height:20px;color:${COLORS.muted}`;
const TABLE =
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"';

const FOOTER =
  'You get this email because the email digest is on in your Houndex settings.';

/** The texts of one vacancy. The HTML and the plain text show the same ones. */
interface VacancyTexts {
  readonly title: string;
  readonly url: string;
  readonly lines: readonly string[];
  readonly sources: readonly { label: string; url: string }[];
}

function vacancyTexts(vacancy: Vacancy, appOrigin: string): VacancyTexts {
  return {
    title: vacancy.title,
    url: `${appOrigin}/vacancies/${vacancy.id}`,
    lines: [
      vacancy.companyName ?? 'Company not shown',
      salaryText(vacancy.salary),
      placeText(vacancy),
    ],
    // The URL is outside data: a URL that is not safe gets no link (SEC-03.6).
    sources: vacancy.sources.flatMap(({ site, url }) => {
      const safeUrl = safeHttpUrl(url);
      return safeUrl
        ? [{ label: `Open on ${siteName(site)}`, url: safeUrl }]
        : [];
    }),
  };
}

function link(url: string, text: string, color: string): string {
  return `<a href="${escapeHtml(url)}" style="color:${color};text-decoration:underline">${escapeHtml(text)}</a>`;
}

function vacancyHtml({ title, url, lines, sources }: VacancyTexts): string {
  const siteLinks = sources.map((source) =>
    link(source.url, source.label, COLORS.muted),
  );
  return `<tr><td style="padding:16px 0;border-top:1px solid ${COLORS.line}">
<p style="margin:0 0 4px;font-size:18px;line-height:26px;font-weight:bold">${link(url, title, COLORS.foreground)}</p>
${lines.map((line) => `<p style="margin:0">${escapeHtml(line)}</p>`).join('\n')}
<p style="margin:4px 0 0;${SMALL}">${siteLinks.join(' &#183; ')}</p>
</td></tr>`;
}

function vacancyText({ title, url, lines, sources }: VacancyTexts): string {
  return [
    title,
    ...lines,
    url,
    ...sources.map((source) => `${source.label}: ${source.url}`),
  ].join('\n');
}

export function digestEmail({
  vacancies,
  total,
  appOrigin,
  digestId,
}: DigestContent): Pick<EmailMessage, 'subject' | 'html' | 'text'> {
  const heading = total === 1 ? '1 new vacancy' : `${total} new vacancies`;
  const intro =
    total === 1
      ? 'Your search requests found it. You have not opened it yet.'
      : 'Your search requests found them. You have not opened them yet.';
  const subject = `${heading} on Houndex`;
  const items = vacancies.map((vacancy) => vacancyTexts(vacancy, appOrigin));
  const others = total - vacancies.length;
  const more = others > 0 ? `And ${others} more.` : null;
  const feedUrl = `${appOrigin}/vacancies?status=new`;
  const unsubscribeUrl = `${appOrigin}/unsubscribe?token=${digestId}`;
  const settingsUrl = `${appOrigin}/settings/notifications`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${subject}</title>
</head>
<body style="margin:0;background:${COLORS.surface}">
${TABLE}><tr><td align="center" style="padding:24px 12px">
${TABLE} style="max-width:600px;background:${COLORS.background};border-radius:16px;${FONT};font-size:16px;line-height:24px;color:${COLORS.foreground}"><tr><td style="padding:24px">
<h1 style="margin:0 0 4px;font-size:24px;line-height:32px">${heading}</h1>
<p style="margin:0 0 20px;color:${COLORS.muted}">${intro}</p>
${TABLE}>
${items.map(vacancyHtml).join('\n')}
</table>
${more ? `<p style="margin:0;padding:16px 0 0;border-top:1px solid ${COLORS.line}">${more}</p>` : ''}
<p style="margin:20px 0 0"><a href="${escapeHtml(feedUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:${COLORS.action};color:${COLORS.onAction};text-decoration:none">Open all new vacancies</a></p>
</td></tr></table>
<p style="max-width:600px;margin:16px auto 0;${FONT};${SMALL}">${FOOTER}<br>${link(unsubscribeUrl, 'Unsubscribe', COLORS.muted)} &#183; ${link(settingsUrl, 'Change the settings', COLORS.muted)}</p>
</td></tr></table>
</body>
</html>`;

  const text = [
    `${heading}\n${intro}`,
    ...items.map(vacancyText),
    ...(more ? [more] : []),
    `Open all new vacancies: ${feedUrl}`,
    `${FOOTER}\nUnsubscribe: ${unsubscribeUrl}\nChange the settings: ${settingsUrl}`,
  ].join('\n\n');

  return { subject, html, text };
}
