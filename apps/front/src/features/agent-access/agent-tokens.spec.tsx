// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { resetDemoStore } from "@/lib/demo/demo-store";
import { getQueryClient } from "@/lib/query-client";
import { renderFeature } from "@/test/feature-test-utils";
import { listAgentTokens, type AgentToken } from "./agent-tokens.api";
import { AgentTokens } from "./agent-tokens";

// Unit tests of change 261222-0657. Names come from
// openspec/specs/settings-pages/spec.md.

const T1: AgentToken = {
  id: 1,
  name: "Claude",
  createdAt: "2026-12-22T08:05:00Z",
  lastUsedAt: null,
};
const NEW_TOKEN = "demo-token-2-not-real";

async function createToken(name: string) {
  fireEvent.change(await screen.findByLabelText("Token name"), {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create a token" }));
}

beforeEach(() => {
  resetDemoStore({ agentTokens: [T1] });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("List of agent tokens", () => {
  it("Token that no agent used", async () => {
    renderFeature(<AgentTokens />);

    const item = await screen.findByRole("listitem");
    for (const text of ["Claude", "Created: 22 Dec 2026", "Not used yet"]) {
      expect(item.textContent).toContain(text);
    }
  });

  it("List has no token text (SEC-02.4)", async () => {
    for (const item of await listAgentTokens()) {
      expect(Object.keys(item).sort()).toEqual([
        "createdAt",
        "id",
        "lastUsedAt",
        "name",
      ]);
    }
  });
});

describe("New agent token", () => {
  it("Customer creates a token", async () => {
    renderFeature(<AgentTokens />);
    await createToken("Agent");

    expect(await screen.findByText(NEW_TOKEN)).toBeDefined();
    expect(
      screen.getByText("Copy the token now. Houndex does not show it again."),
    ).toBeDefined();
    expect(await screen.findByText("Agent")).toBeDefined();
    // The token must not stay in the memory of React Query (SG5).
    const client = getQueryClient();
    const cached = JSON.stringify([
      client
        .getQueryCache()
        .getAll()
        .map(({ state }) => state),
      client
        .getMutationCache()
        .getAll()
        .map(({ state }) => state),
    ]);
    expect(cached).not.toContain(NEW_TOKEN);
  });

  it("Token text goes away", async () => {
    renderFeature(<AgentTokens />);
    await createToken("Agent");
    await screen.findByText(NEW_TOKEN);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByText(NEW_TOKEN)).toBeNull();
  });

  it("Wrong token name", async () => {
    renderFeature(<AgentTokens />);
    await createToken("   ");

    expect(
      await screen.findByText("Write a name of 1 to 50 characters."),
    ).toBeDefined();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("Token limit", async () => {
    resetDemoStore({
      agentTokens: [1, 2, 3, 4, 5].map((id) => ({ ...T1, id })),
    });
    renderFeature(<AgentTokens />);

    expect(
      await screen.findByText(
        "You have 5 of 5 tokens. Revoke one to create another.",
      ),
    ).toBeDefined();
    expect(screen.queryByLabelText("Token name")).toBeNull();
  });

  it("Browser refuses the copy", async () => {
    const lines = (["log", "info", "warn", "error"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: vi
          .fn()
          .mockRejectedValue(
            new DOMException("Write permission denied.", "NotAllowedError"),
          ),
      },
    });
    renderFeature(<AgentTokens />);
    await createToken("Agent");
    await screen.findByText(NEW_TOKEN);

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(
      await screen.findByText("Cannot copy. Select the text and copy it."),
    ).toBeDefined();
    expect(JSON.stringify(lines.map((line) => line.mock.calls))).not.toContain(
      NEW_TOKEN,
    );
  });
});

describe("Revocation of an agent token", () => {
  it("Customer revokes a token", async () => {
    renderFeature(<AgentTokens />);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
    expect(
      screen.getByText("Revoke this token? The agent then loses the access."),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));

    expect(await screen.findByText("You have no tokens.")).toBeDefined();
  });
});
