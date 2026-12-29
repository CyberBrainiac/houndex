import { escapeHtml, formatKyivDateTime, siteName } from '@repo/shared';
import type { EmailMessage } from '../common/email/email-sender.js';
import type { SiteId } from '../site-query/site-query.types.js';
import type { AlertEvent, AlertType } from './alert-port.js';

// The email of the alerts for the developer (openspec change 261229-1509, AE5, design.md §2).

/** The fields of an `alert_event` row that the email shows. */
export interface AlertRow {
  readonly type: AlertType;
  readonly level: string;
  readonly site: SiteId | null;
  readonly cycleId: number | null;
  readonly runId: number | null;
  readonly details: AlertEvent['details'];
  readonly createdAt: Date;
}

/** What happened and what to do. A new alert type with no text does not compile. */
const TEXTS: Readonly<Record<AlertType, string>> = {
  'site.blocked':
    'The site refused the scraper. It is off until the next cycle. When this repeats, turn the site off.',
  'parser.layout_changed':
    'The page of the site has a new layout. The snapshot of the run has the page. The adapter needs a fix.',
  'parser.list_not_found':
    'The result page does not exist. The site changed its URLs, or the adapter builds a wrong one.',
  'cycle.degraded':
    'The site gave no vacancy, but it had some before. Open the site and compare.',
  'job.dead':
    'The job of the site failed after all retries. The log of the worker has the reason.',
  'job.stale': 'A run gives no sign of life. Look at the worker.',
  'email.stopped': 'The email digest stopped. Look at the account of Resend.',
};

/** The lines of one alert: the HTML and the plain text have the same ones. */
function alertLines(alert: AlertRow): string[] {
  return [
    `${alert.level.toUpperCase()} ${alert.type}`,
    TEXTS[alert.type],
    ...(alert.site ? [`Site: ${siteName(alert.site)}`] : []),
    `Time: ${formatKyivDateTime(alert.createdAt.toISOString())}`,
    ...(alert.cycleId === null ? [] : [`Cycle: ${alert.cycleId}`]),
    ...(alert.runId === null ? [] : [`Run: ${alert.runId}`]),
    ...Object.entries(alert.details).map(
      ([name, value]) => `${name}: ${value}`,
    ),
  ];
}

function subjectOf(alerts: readonly AlertRow[]): string {
  const [first] = alerts;
  if (alerts.length !== 1 || !first) return `Houndex: ${alerts.length} alerts`;
  return `Houndex alert: ${first.type}${first.site ? `, ${first.site}` : ''}`;
}

/** One email with all alerts, in the given order. */
export function alertEmail(
  alerts: readonly AlertRow[],
): Pick<EmailMessage, 'subject' | 'html' | 'text'> {
  const subject = subjectOf(alerts);
  const items = alerts.map(alertLines);
  // An alert can have text of a job site (SEC-08.6).
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(subject)}</title>
</head>
<body style="font-family:Arial,sans-serif;font-size:16px;line-height:24px">
${items
  .map(
    ([title = '', ...lines]) =>
      `<p><strong>${escapeHtml(title)}</strong><br>${lines.map(escapeHtml).join('<br>')}</p>`,
  )
  .join('\n')}
</body>
</html>`;
  return {
    subject,
    html,
    text: items.map((lines) => lines.join('\n')).join('\n\n'),
  };
}
