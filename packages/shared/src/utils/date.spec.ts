import {
  formatKyivDate,
  formatKyivDateTime,
  kyivDay,
  parseKyivDateTime,
} from './date.js';

// Unit tests of change 261217-1344 (DJ6). Names come from
// openspec/changes/261217-1344-djinni-adapter/specs/shared-helpers/spec.md.

describe('Kyiv local time', () => {
  it('Winter time', () => {
    expect(parseKyivDateTime('2026-12-16T16:22:17.562600')).toEqual(
      new Date('2026-12-16T14:22:17.562Z'),
    );
  });

  it('Summer time', () => {
    expect(parseKyivDateTime('2026-07-01T12:00:00')).toEqual(
      new Date('2026-07-01T09:00:00.000Z'),
    );
  });

  it('Text with an offset is refused', () => {
    expect(parseKyivDateTime('2026-07-01T12:00:00+03:00')).toBeNull();
    expect(parseKyivDateTime('yesterday')).toBeNull();
  });

  it.each([
    // The last hour of winter time and the first hour of summer time (29 March 2026).
    ['2026-03-29T02:59:59', '2026-03-29T00:59:59.000Z'],
    ['2026-03-29T04:00:00', '2026-03-29T01:00:00.000Z'],
    // After the end of summer time (25 October 2026).
    ['2026-10-25T05:00:00', '2026-10-25T03:00:00.000Z'],
    ['2026-12-16T16:22:17.5', '2026-12-16T14:22:17.500Z'],
  ])('Time %s', (text, utc) => {
    expect(parseKyivDateTime(text)).toEqual(new Date(utc));
  });

  it.each(['2026-02-30T10:00:00', '2026-12-16T24:00:00', '2026-12-16', ''])(
    'Text %s is not a date',
    (text) => {
      expect(parseKyivDateTime(text)).toBeNull();
    },
  );
});

// Unit tests of change 261222-0654. Names come from
// openspec/specs/shared-helpers/spec.md.
describe('Kyiv date text', () => {
  it('Date text in winter', () => {
    expect(formatKyivDate('2026-12-22T08:05:00Z')).toBe('22 Dec 2026');
    expect(formatKyivDateTime('2026-12-22T08:05:00Z')).toBe(
      '22 Dec 2026, 10:05',
    );
  });

  it('Date text of the next day in Kyiv', () => {
    expect(formatKyivDate('2026-07-01T21:30:00Z')).toBe('2 Jul 2026');
    expect(formatKyivDateTime('2026-07-01T21:30:00Z')).toBe(
      '2 Jul 2026, 00:30',
    );
  });
});

// Unit test of change 261226-1415 (ED2). The names come from openspec/specs/shared-helpers/spec.md.
describe('Day in Kyiv', () => {
  it('Evening in UTC is the next day in Kyiv', () => {
    expect(
      ['2026-12-26T22:30:00Z', '2026-07-01T20:59:00Z'].map((time) =>
        kyivDay(new Date(time)),
      ),
    ).toEqual(['2026-12-27', '2026-07-01']);
  });
});
