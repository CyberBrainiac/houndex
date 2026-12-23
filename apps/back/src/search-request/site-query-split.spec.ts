import { splitSearchRequest } from './site-query-split.js';

// Unit test of change 261223-0914. Names come from
// openspec/changes/261223-0914-search-request-api/specs/search-request/spec.md.

describe('Division into site queries', () => {
  it('Two keywords give six drafts', () => {
    const drafts = splitSearchRequest({
      keywords: ['React', 'QA'],
      excludeWords: ['senior'],
      minSalaryUsd: null,
      siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }],
    });

    const expLevel = [{ name: 'exp_level', value: '2y' }];
    // toEqual() also fails for an excluded word or a salary in a draft.
    expect(drafts).toEqual([
      { site: 'djinni', keyword: 'React', filters: expLevel },
      { site: 'djinni', keyword: 'QA', filters: expLevel },
      { site: 'dou', keyword: 'React', filters: [] },
      { site: 'dou', keyword: 'QA', filters: [] },
      { site: 'happymonday', keyword: 'React', filters: [] },
      { site: 'happymonday', keyword: 'QA', filters: [] },
    ]);
  });
});
