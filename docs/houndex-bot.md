# HoundexBot

HoundexBot is the vacancy scraper of Houndex, an open-source job search tool. It reads public vacancy lists, so that a person gets the new vacancies of their searches in one place. Each vacancy links to its original page on the site.

Each request of the bot has this `User-Agent` header:

```text
HoundexBot/<version> (+https://github.com/CyberBrainiac/houndex/blob/main/docs/houndex-bot.md)
```

## What the bot reads

- Only public pages: result pages of a vacancy search, vacancy feeds and vacancy pages.
- No page that needs a login. The bot has no account on a site and sends no cookies.
- The searches of the users only, not a full copy of a site.

The sites:

- [Happy Monday](https://happymonday.ua): only its official feed for aggregators (`/jobs-feed.json`), the jobs changed since the last run. One request every 2.5 seconds or more.
- [DOU](https://jobs.dou.ua): only its public RSS search (`/vacancies/feeds/?search=<keyword>`), one request for each search. One request every 3 seconds or more.
- [Djinni](https://djinni.co): only its public search pages (`/jobs/?all_keywords=<keyword>`), page by page, until the vacancies are older than 14 days. One request every 3 seconds or more.

## How fast

- One request at a time to a site, with a pause between two requests (2.5 to 3 seconds).
- A search stops at the vacancies older than 14 days.
- After a `429` or `503` response, the bot waits for `Retry-After` and makes the pause longer until the end of the run.
- A block page (for example `403` or a challenge) stops the bot on that site until the next run. The bot never tries to pass a challenge or a captcha, and never changes its `User-Agent`.
- A run starts two times a day.

## How to ask the bot to stop

Open an issue in [github.com/CyberBrainiac/houndex/issues](https://github.com/CyberBrainiac/houndex/issues). Give the site and what to stop. The developer turns off the adapter of that site and deletes its vacancies.

The technical rules of the bot are in [`scraper-architecture.md`](scraper-architecture.md).
