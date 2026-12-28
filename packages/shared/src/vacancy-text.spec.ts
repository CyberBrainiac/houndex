import { salaryText, siteName } from './vacancy-text.js';
import type { VacancySalary } from './vacancy.js';

// Unit tests of the changes 261223-1515 and 261226-1415 (ED9). Names come from
// openspec/specs/vacancy-pages/spec.md.

function salary(fields: Partial<VacancySalary>): VacancySalary {
  return { min: null, max: null, currency: 'USD', period: 'month', ...fields };
}

describe('Salary text', () => {
  it('Salary with a period', () => {
    expect(
      [
        salary({ min: 40, max: 40, period: 'hour' }),
        salary({ min: 60000, max: 80000, currency: 'EUR', period: 'year' }),
        salary({ min: 2000, max: 3000 }),
      ].map(salaryText),
    ).toEqual(['40 USD per hour', '60000–80000 EUR per year', '2000–3000 USD']);
  });

  it('Salary with one limit', () => {
    expect(
      [salary({ min: 3000 }), salary({ max: 50, period: 'hour' }), null].map(
        salaryText,
      ),
    ).toEqual(['from 3000 USD', 'up to 50 USD per hour', 'Salary not shown']);
  });
});

describe('Name of a site', () => {
  it('Known site and new site', () => {
    expect(['happymonday', 'newsite', 'constructor'].map(siteName)).toEqual([
      'Happy Monday',
      'newsite',
      'constructor',
    ]);
  });
});
