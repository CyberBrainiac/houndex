import { alertEmail } from './alert-template.js';
import type { AlertRow } from './alert-template.js';

// Unit tests of change 261229-1509. Names come from openspec/specs/scrape-alerts/spec.md.

function row1(changes: Partial<AlertRow> = {}): AlertRow {
  return {
    type: 'site.blocked',
    level: 'critical',
    site: 'dou',
    cycleId: 5,
    runId: 9,
    details: { errorKind: 'block' },
    createdAt: new Date('2026-12-29T08:05:00Z'),
    ...changes,
  };
}

const row2 = row1({
  type: 'cycle.degraded',
  level: 'warning',
  site: 'happymonday',
  runId: 11,
  details: { previousFound: 242 },
});

describe('Content of the alert email', () => {
  it('One alert', () => {
    const { subject, text } = alertEmail([row1()]);

    expect(subject).toBe('Houndex alert: site.blocked, dou');
    for (const part of [
      'CRITICAL site.blocked',
      'Site: DOU',
      'Time: 29 Dec 2026, 10:05',
      'Cycle: 5',
      'Run: 9',
      'errorKind: block',
    ]) {
      expect(text).toContain(part);
    }
  });

  it('More alerts', () => {
    const { subject, text } = alertEmail([row1(), row2]);

    expect(subject).toBe('Houndex: 2 alerts');
    const first = text.indexOf('CRITICAL site.blocked');
    const second = text.indexOf('WARNING cycle.degraded');
    expect(first).toBeGreaterThanOrEqual(0);
    expect(second).toBeGreaterThan(first);
    expect(text.indexOf('previousFound: 242')).toBeGreaterThan(second);
  });

  it('Alert with no site', () => {
    const { subject, text } = alertEmail([
      row1({
        type: 'email.stopped',
        site: null,
        cycleId: null,
        runId: null,
        details: { reason: 'quota' },
      }),
    ]);

    expect(subject).toBe('Houndex alert: email.stopped');
    expect(text).not.toMatch(/Site:|Cycle:|Run:/);
  });

  it('Text of a site cannot add HTML (SEC-08.6)', () => {
    const { html } = alertEmail([
      row1({ details: { message: '<img src=x>' } }),
    ]);

    expect(html).toContain('&#60;img src=x&#62;');
    expect(html).not.toContain('<img');
  });
});
