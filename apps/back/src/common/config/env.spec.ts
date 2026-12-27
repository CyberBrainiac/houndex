import { readFileSync } from 'node:fs';
import { parseEnv as parseEnvFile } from 'node:util';
import { EnvError, parseEnv } from './env.js';

// Unit tests of change 261207-1139. Names come from
// openspec/specs/back-config/spec.md, and of the changes that add a variable
// (261208-1519 and later).

/** The smallest source that parseEnv() accepts (openspec change 261217-1318, DB4). */
const base = { DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db' };

/** The error that `run` throws. */
function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('No error was thrown');
}

describe('Env check at startup', () => {
  it('Missing values get defaults (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({
      PORT: 3000,
      CORS_ORIGIN: 'http://localhost:3001',
    });
  });

  it('Wrong port stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ ...base, PORT: 'abc' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('PORT');
  });

  it('Wrong origin stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, CORS_ORIGIN: 'https://app.example/path' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('CORS_ORIGIN');
  });

  it('Error message has no values (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, CORS_ORIGIN: 'secret-value-123' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).not.toContain('secret-value-123');
  });
});

describe('App version variable', () => {
  it('Missing version is unknown (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({ APP_VERSION: 'unknown' });
  });

  it('Wrong version stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, APP_VERSION: 'v1 <script>' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('APP_VERSION');
  });
});

describe('Trusted proxy variable', () => {
  it('Missing proxy count is 0 (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({ TRUST_PROXY: 0 });
  });

  it('Wrong proxy count stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ ...base, TRUST_PROXY: 'true' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('TRUST_PROXY');
  });
});

describe('Log format variable', () => {
  it('Missing log format is text (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({ LOG_FORMAT: 'text' });
  });

  it('Wrong log format stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ ...base, LOG_FORMAT: 'xml' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('LOG_FORMAT');
  });
});

describe('Database URL variable', () => {
  it('Missing database URL stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({}));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('DATABASE_URL');
  });

  it('Wrong database protocol stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ DATABASE_URL: 'mysql://u:p@127.0.0.1/db' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('DATABASE_URL');
    expect((error as EnvError).message).not.toContain('u:p');
  });

  it('Postgres URL is accepted (SEC-07.3)', () => {
    expect(
      parseEnv({ DATABASE_URL: 'postgres://u:p@db.example:5432/app' }),
    ).toMatchObject({ DATABASE_URL: 'postgres://u:p@db.example:5432/app' });
  });
});

describe('Pool size variable', () => {
  it('Missing pool size is 5 (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({ DATABASE_POOL_MAX: 5 });
  });

  it('Wrong pool size stops the start (SEC-07.3)', () => {
    const error = thrown(() => parseEnv({ ...base, DATABASE_POOL_MAX: '50' }));

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('DATABASE_POOL_MAX');
  });
});

// Change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/back-config/spec.md.
describe('Scraper sites variable', () => {
  it('Missing scraper sites are all sites (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({
      SCRAPER_SITES: ['djinni', 'dou', 'happymonday'],
    });
  });

  it('Empty scraper sites turn all sites off (SEC-07.3)', () => {
    expect(parseEnv({ ...base, SCRAPER_SITES: '' })).toMatchObject({
      SCRAPER_SITES: [],
    });
  });

  it('Unknown site stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, SCRAPER_SITES: 'dou,workua' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('SCRAPER_SITES');
    expect((error as EnvError).message).not.toContain('workua');
  });
});

// Changes 261223-1521 and 261223-1522. Names come from
// openspec/changes/261223-1522-frankfurter-rates/specs/back-config/spec.md.
describe('Currency rate sources variable', () => {
  /** The message of the EnvError for the value. */
  function messageFor(value: string): string {
    const error = thrown(() =>
      parseEnv({ ...base, CURRENCY_RATE_SOURCES: value }),
    );
    expect(error).toBeInstanceOf(EnvError);
    return (error as EnvError).message;
  }

  it('Missing currency sources are the default (SEC-07.3)', () => {
    expect(parseEnv(base)).toMatchObject({
      CURRENCY_RATE_SOURCES: ['nbu', 'frankfurter'],
    });
  });

  it('Order of the currency sources stays', () => {
    expect(
      parseEnv({ ...base, CURRENCY_RATE_SOURCES: 'frankfurter, nbu' }),
    ).toMatchObject({ CURRENCY_RATE_SOURCES: ['frankfurter', 'nbu'] });
  });

  it('Empty currency sources stop the start (SEC-07.3)', () => {
    expect(messageFor('')).toContain('CURRENCY_RATE_SOURCES');
  });

  it('Unknown currency source stops the start (SEC-07.3)', () => {
    const message = messageFor('nbu,mybank');

    expect(message).toContain('CURRENCY_RATE_SOURCES');
    expect(message).not.toContain('mybank');
  });

  it('Repeated currency source stops the start (SEC-07.3)', () => {
    expect(messageFor('nbu,nbu')).toContain('CURRENCY_RATE_SOURCES');
  });
});

// Change 261223-1259.
describe('Development admin token variable', () => {
  it('Missing token has no value (SEC-07.3)', () => {
    expect(parseEnv(base).DEV_ADMIN_TOKEN).toBeUndefined();
    expect(
      parseEnv({ ...base, DEV_ADMIN_TOKEN: 'a'.repeat(32) }).DEV_ADMIN_TOKEN,
    ).toBe('a'.repeat(32));
  });

  it('Short token stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, DEV_ADMIN_TOKEN: 'short-token' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('DEV_ADMIN_TOKEN');
    expect((error as EnvError).message).not.toContain('short-token');
  });
});

// Change 261223-1517.
describe('Saved pages variable', () => {
  it('Saved pages are on', () => {
    expect(
      parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'true' }).SCRAPER_SAVE_PAGES,
    ).toBe('true');
  });

  it('Saved pages are off by default', () => {
    expect(parseEnv(base).SCRAPER_SAVE_PAGES).toBeUndefined();
  });

  it('Wrong value stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'yes' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('SCRAPER_SAVE_PAGES');
  });
});

// Change 261226-1413.
describe('Resend key variable', () => {
  it('Missing Resend key is allowed', () => {
    expect(parseEnv(base).RESEND_API_KEY).toBeUndefined();
    expect(
      parseEnv({ ...base, RESEND_API_KEY: 're_test_0123456789' })
        .RESEND_API_KEY,
    ).toBe('re_test_0123456789');
  });

  it('Wrong Resend key stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, RESEND_API_KEY: 'my-secret-key' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('RESEND_API_KEY');
    expect((error as EnvError).message).not.toContain('my-secret-key');
  });
});

// Change 261226-1417.
describe('Resend webhook secret variable', () => {
  it('Missing webhook secret is allowed', () => {
    const secret = `whsec_${Buffer.from('0123456789abcdef01234567').toString('base64')}`;

    expect(parseEnv(base).RESEND_WEBHOOK_SECRET).toBeUndefined();
    expect(
      parseEnv({ ...base, RESEND_WEBHOOK_SECRET: secret })
        .RESEND_WEBHOOK_SECRET,
    ).toBe(secret);
  });

  it('Wrong webhook secret stops the start (SEC-07.3)', () => {
    const error = thrown(() =>
      parseEnv({ ...base, RESEND_WEBHOOK_SECRET: 'my-secret-value' }),
    );

    expect(error).toBeInstanceOf(EnvError);
    expect((error as EnvError).message).toContain('RESEND_WEBHOOK_SECRET');
    expect((error as EnvError).message).not.toContain('my-secret-value');
  });
});

// Change 261223-1016.
describe('Env example of the back app', () => {
  it('Copy of the example passes the check (SEC-07.3)', () => {
    const example = readFileSync(
      new URL('../../../.env.example', import.meta.url),
      'utf8',
    );

    expect(parseEnv({ ...parseEnvFile(example), ...base })).toEqual(
      parseEnv(base),
    );
  });
});
