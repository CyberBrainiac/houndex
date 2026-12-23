import type { CatalogFilterDto } from './dto/create-site-filter-catalog.dto.js';
import { checkCatalogRules } from './site-filter-rules.js';

// Unit tests of change 261223-0912. Names come from
// openspec/changes/261223-0912-site-filter-catalog/specs/site-filter/spec.md.

const exp: CatalogFilterDto = {
  name: 'exp_level',
  label: 'Experience',
  param: 'exp_level',
  multiple: true,
  options: [
    { value: '2y', label: '2 years', siteValue: '2y' },
    { value: '3y', label: '3 years', siteValue: '3y' },
  ],
};
const [twoYears, threeYears] = exp.options as [
  CatalogFilterDto['options'][number],
  CatalogFilterDto['options'][number],
];

describe('Rules of a catalog', () => {
  it('Correct catalog has no problem', () => {
    expect(checkCatalogRules('djinni', [], [exp])).toEqual([]);
  });

  it('Changed site key is correct', () => {
    const renamed: CatalogFilterDto = {
      ...exp,
      param: 'experience',
      options: [{ ...twoYears, siteValue: '2' }, threeYears],
    };

    expect(checkCatalogRules('djinni', [exp], [renamed])).toEqual([]);
  });

  it('Missing option is a problem', () => {
    const shorter: CatalogFilterDto = { ...exp, options: [threeYears] };

    const problems = checkCatalogRules('djinni', [exp], [shorter]);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('exp_level');
    expect(problems[0]).toContain('2y');
  });

  it('Retired option is correct', () => {
    const retired: CatalogFilterDto = {
      ...exp,
      options: [{ ...twoYears, retired: true }, threeYears],
    };

    expect(checkCatalogRules('djinni', [exp], [retired])).toEqual([]);
  });

  it('Repeated names are a problem', () => {
    const problems = checkCatalogRules('djinni', [], [exp, exp]);

    expect(problems.join('; ')).toContain('exp_level');

    // A retired filter can keep a param that a new filter uses now.
    const retired: CatalogFilterDto = { ...exp, name: 'old', retired: true };
    expect(checkCatalogRules('djinni', [], [exp, retired])).toEqual([]);
    // Two options with the same value.
    const twice: CatalogFilterDto = { ...exp, options: [twoYears, twoYears] };
    expect(checkCatalogRules('djinni', [], [twice])).toHaveLength(1);
  });

  it('Parameter of the adapter is a problem', () => {
    const paged: CatalogFilterDto = { ...exp, param: 'page' };

    const problems = checkCatalogRules('djinni', [], [paged]);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('page');
  });

  it('Feed site has no filters', () => {
    const problems = checkCatalogRules('happymonday', [], [exp]);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('happymonday');
    expect(checkCatalogRules('happymonday', [], [])).toEqual([]);
  });
});
