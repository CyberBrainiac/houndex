// @vitest-environment jsdom
import {
  createAgentToken,
  listAgentTokens,
} from "@/features/agent-access/agent-tokens.api";
import { resetDemoStore } from "./demo-store";

// Unit tests of the changes 261222-0653 and 261223-1515. Names come from
// openspec/specs/front-demo-data/spec.md.

const namesOf = async () => (await listAgentTokens()).map(({ name }) => name);

beforeEach(() => {
  resetDemoStore();
});

describe("Demo store", () => {
  it("Change stays until a reset", async () => {
    await createAgentToken("Cursor");

    expect(await namesOf()).toContain("Cursor");
    resetDemoStore();
    expect(await namesOf()).toEqual(["Claude"]);
  });

  it("Result is a copy", async () => {
    const [item] = await listAgentTokens();
    item.name = "Other";

    expect(await namesOf()).toEqual(["Claude"]);
  });
});
