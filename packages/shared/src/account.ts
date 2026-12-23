// The data of GET /me (openspec change 261223-0911, UA7).

/** The account of the customer who signed in. */
export interface Account {
  id: string;
  email: string;
  name: string;
  /** Empty for a customer, `admin` for an admin. */
  roles: string[];
  /** ISO text in UTC. */
  createdAt: string;
}
