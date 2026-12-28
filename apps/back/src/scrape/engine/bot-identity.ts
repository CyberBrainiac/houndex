// The honest identity of the scraper in each request (openspec change 261217-1331, EN4).
// docs/houndex-bot.md tells a site owner what the bot reads and how to ask to stop it.

/** The page about the bot. The repository is public, so the page has no personal data. */
export const BOT_INFO_URL =
  'https://github.com/CyberBrainiac/houndex/blob/main/docs/houndex-bot.md';

/** The `User-Agent` header of the engine, for the `APP_VERSION` of the deploy. */
export function botUserAgent(appVersion: string): string {
  return `HoundexBot/${appVersion} (+${BOT_INFO_URL})`;
}
