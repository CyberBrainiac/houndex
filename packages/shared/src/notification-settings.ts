// The data of /notification-settings (openspec changes 261226-1414, NS5, and 261226-1417, WH7).

/** The choices of one customer for the digest. */
export interface NotificationSettings {
  /** The customer gets the new vacancies by email, 1 time a day at most. */
  emailDigest: boolean;
  /** The email service cannot send to the address, so the digest went off. */
  emailStopped: boolean;
}
