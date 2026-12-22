# Design — 261222-0657 Settings pages

This file gives the decisions (§1), the shapes of the code (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                               | Reason                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| SG1 | The page `/settings` gets the session from `requireSession()` and gives only `name` and `email` to the component `AccountSettings`.                                                                    | The data is there already, so no request is necessary. The browser gets only the fields that the page shows (SEC-02.5).                  |
| SG2 | The deletion asks a second time with `ConfirmButton`. Then it calls `deleteAccount()`, clears the React Query cache and calls `endSession()`. In the demo, `deleteAccount()` calls `resetDemoStore()`. | The policy of the product: a customer can delete the account and its data. After the deletion, no data of the customer stays in the tab. |
| SG3 | The notification settings are one object: the Telegram connection, the email digest (on or off) and one frequency for both channels. The email digest is off until the customer turns it on.           | MVP-11 and MVP-12 have the same frequencies. One choice is easier than two. An email needs the consent of the customer.                  |
| SG4 | The Telegram connection is a separate action, not a field of the form. In the demo, `connectTelegram()` sets the connection at once.                                                                   | In the product, the bot makes the connection, not the form. The later change opens the bot with a one-time code in this function.        |
| SG5 | `listAgentTokens()` gives the name and the dates of the tokens, never the token. Only `createAgentToken()` gives the token, one time. The page keeps it in the state of the component.                 | The back app saves only a hash of the token (MVP-14). The token is not in the React Query cache and not in a log (SEC-10.6).             |
| SG6 | A customer can have 5 tokens. The name has 1–50 characters after `collapseSpaces()`.                                                                                                                   | One token for each agent is enough. The limit stops a wrong use.                                                                         |
| SG7 | The demo token is the text `demo-token-<id>-not-real`.                                                                                                                                                 | A person or a secret scan must not take it for a real token.                                                                             |
| SG8 | The query keys are `['notification-settings']` and `['agent-tokens']`. Each mutation invalidates its key.                                                                                              | The same rule as change `261222-0653`, SP4.                                                                                              |

## 2. Shapes

```ts
// apps/front/src/features/account/account.api.ts
export function deleteAccount(): Promise<void>;

// apps/front/src/features/notifications/notifications.api.ts
export type DigestFrequency = 'twice_a_day' | 'once_a_day' | 'every_two_days';
export interface NotificationSettings {
  telegramConnected: boolean;
  emailDigest: boolean; // default false
  frequency: DigestFrequency; // default once_a_day
}
export function getNotificationSettings(options?: { signal?: AbortSignal }): Promise<NotificationSettings>;
export function updateNotificationSettings(
  input: Pick<NotificationSettings, 'emailDigest' | 'frequency'>,
): Promise<NotificationSettings>;
export function connectTelegram(): Promise<void>;
export function disconnectTelegram(): Promise<void>;

// apps/front/src/features/agent-access/agent-tokens.api.ts
export interface AgentToken {
  id: number;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}
export function listAgentTokens(options?: { signal?: AbortSignal }): Promise<AgentToken[]>;
export function createAgentToken(name: string): Promise<{ token: string }>;
export function revokeAgentToken(id: number): Promise<void>;
```

The components are `AccountSettings`, `NotificationsView` with `TelegramConnection` and `NotificationSettingsForm`, and `AgentTokens` with `NewAgentToken`, each in the folder of its feature. `NotificationsView` loads the settings one time for its two parts. `NewAgentToken` uses no `useMutation()`, because React Query keeps the result of a mutation in its cache (SG5).

## 3. Texts

| Place                   | Text                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Account                 | `Name: Demo customer`, `Email: customer@demo.example`, button `Delete the account`                                                |
| Account, question       | `Delete the account and all its data? You cannot undo this.`, buttons `Delete the account` and `Keep`                             |
| Telegram, not connected | `Telegram is not connected.`, button `Connect Telegram`                                                                           |
| Telegram, connected     | `Telegram is connected. The bot sends the new vacancies to you.`, button `Disconnect Telegram`                                    |
| Digest form             | Checkbox `Send the digest to my email`, group `Frequency` with `2 times a day`, `1 time a day`, `1 time in 2 days`, button `Save` |
| Digest saved            | `The settings are saved.` in an element with `role="status"`, below `PawTrail` (change `261222-1403`)                             |
| Agent access, help      | `An AI agent uses a token to read your vacancies. It cannot change them. Give a token only to an agent that you trust.`           |
| No token                | `You have no tokens.`                                                                                                             |
| Token item              | `<name>`, `Created: 22 Dec 2026`, `Last used: 22 Dec 2026, 10:05` or `Not used yet`, button `Revoke`                              |
| New token               | Field `Token name`, button `Create a token`                                                                                       |
| Wrong name              | `Write a name of 1 to 50 characters.`                                                                                             |
| Token limit             | `You have 5 of 5 tokens. Revoke one to create another.`                                                                           |
| Token result            | `Copy the token now. Houndex does not show it again.`, the token, buttons `Copy` and `Close`                                      |
| Copy result             | `The token is copied.`, or `Cannot copy. Select the text and copy it.`                                                            |
| Revoke, question        | `Revoke this token? The agent then loses the access.`, buttons `Revoke` and `Keep`                                                |

## 4. Not in this change

| Item                                      | Where it goes                                    |
| ----------------------------------------- | ------------------------------------------------ |
| Language of the app                       | A change of the translations (MVP-06)            |
| Endpoints, bot, email and MCP server      | The changes of MVP-06, MVP-11, MVP-12 and MVP-14 |
| Consent to the terms at the first sign-in | The sign-in change                               |
