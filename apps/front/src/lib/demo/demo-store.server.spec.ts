import { demoStore } from "./demo-store";

// Unit test of change 261222-0653 (environment `node`). Names come from
// openspec/specs/front-demo-data/spec.md.

describe("Demo store", () => {
  it("No demo store on the Next server", () => {
    expect(() => demoStore()).toThrow();
  });
});
