import { parseSalaryText } from './salary.js';

// Unit tests of change 261217-1343 (DO8). Names come from
// openspec/changes/261217-1343-dou-adapter/specs/shared-helpers/spec.md; the table rows come
// from design.md §4 of that change.

describe('Salary text', () => {
  it('Range in dollars', () => {
    expect(parseSalaryText('$3000–4500')).toEqual({
      min: 3000,
      max: 4500,
      currency: 'USD',
      period: 'month',
    });
  });

  it('Minimum only', () => {
    expect(parseSalaryText('від $1200')).toEqual({
      min: 1200,
      max: null,
      currency: 'USD',
      period: 'month',
    });
  });

  it('Hryvnias with spaces in the numbers', () => {
    expect(parseSalaryText('25 000–35 000 грн')).toEqual({
      min: 25000,
      max: 35000,
      currency: 'UAH',
      period: 'month',
    });
  });

  it('Text that is not a salary', () => {
    expect(parseSalaryText('Київ')).toBeNull();
    expect(parseSalaryText('3000')).toBeNull();
  });

  it.each([
    ['$3000–4500', 3000, 4500, 'USD'],
    ['$3000-4500', 3000, 4500, 'USD'],
    ['від $1200', 1200, null, 'USD'],
    ['до $2500', null, 2500, 'USD'],
    ['$2000', 2000, 2000, 'USD'],
    ['25 000–35 000 грн', 25000, 35000, 'UAH'],
    ['25000–35000 ₴', 25000, 35000, 'UAH'],
    ['€1500–2000', 1500, 2000, 'EUR'],
    ['1500–2000 €', 1500, 2000, 'EUR'],
  ])('Design row %s', (text, min, max, currency) => {
    expect(parseSalaryText(text)).toEqual({
      min,
      max,
      currency,
      period: 'month',
    });
  });

  it.each(['Київ', 'віддалено', '3000', '$4500–3000', '$', ''])(
    'Design row %s gives null',
    (text) => {
      expect(parseSalaryText(text)).toBeNull();
    },
  );
});
