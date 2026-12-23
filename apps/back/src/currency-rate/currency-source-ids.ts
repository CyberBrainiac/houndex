/**
 * The IDs that CURRENCY_RATE_SOURCES accepts (openspec change 261223-1521, CA2). They are not in
 * the source files, so env.ts does not import the sources.
 */
export const CURRENCY_SOURCE_IDS = ['nbu', 'frankfurter'] as const;

export type CurrencySourceId = (typeof CURRENCY_SOURCE_IDS)[number];
