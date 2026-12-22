import type { Session } from "@/lib/session/session";

// Shared data of openspec change 261222-0651 for the unit tests.

export const DEMO_CUSTOMER: Session = {
  id: "demo-customer",
  name: "Demo customer",
  email: "customer@demo.example",
  roles: [],
};

export const DEMO_ADMIN: Session = {
  id: "demo-admin",
  name: "Demo admin",
  email: "admin@demo.example",
  roles: ["admin"],
};

/**
 * The mocks of `next/navigation`. The real `redirect()` and `notFound()` throw, so the code after
 * them never runs. Use: `vi.mock("next/navigation", () => navigationMock())`.
 */
export function navigationMock() {
  return {
    redirect: vi.fn((path: string) => {
      throw new Error(`REDIRECT ${path}`);
    }),
    notFound: vi.fn(() => {
      throw new Error("NOT_FOUND");
    }),
    usePathname: vi.fn(() => "/"),
  };
}
