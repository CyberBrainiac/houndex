import { signInTarget } from "./sign-in-target";

// Unit tests of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

describe("Target after the sign-in", () => {
  it("Path of the app is kept", () => {
    expect(signInTarget("/vacancies?status=applied")).toBe(
      "/vacancies?status=applied",
    );
  });

  it("Missing target opens the vacancies", () => {
    for (const next of [undefined, "/", ["/a", "/b"]]) {
      expect(signInTarget(next)).toBe("/vacancies");
    }
  });

  it("Outside address is refused (SEC-03.7)", () => {
    for (const next of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
    ]) {
      expect(signInTarget(next)).toBe("/vacancies");
    }
  });
});
