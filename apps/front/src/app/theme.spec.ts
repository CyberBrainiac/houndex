import { globSync, readFileSync } from "node:fs";
import path from "node:path";

// Unit tests of change 261223-1453. Names come from
// openspec/changes/261223-1453-warm-coat-look/specs/front-design/spec.md.

const source = path.resolve(import.meta.dirname, "..");
const template = path.resolve(source, "../../../docs/design-system/tokens.css");

/** The variables of the block after the selector, as `name -> value`. */
function variablesOf(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No block ${selector}`);
  const block = css.slice(start, css.indexOf("}", start));
  return new Map(
    [...block.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

describe("Tokens of the design template", () => {
  it("Colors agree with the template", () => {
    const code = readFileSync(path.join(source, "app/globals.css"), "utf8");
    const dark = code.slice(code.indexOf("prefers-color-scheme: dark"));
    const tokens = readFileSync(template, "utf8");
    const pairs = [
      [
        variablesOf(code, ":root"),
        variablesOf(tokens, ':root, [data-theme="light"]'),
      ],
      [variablesOf(dark, ":root"), variablesOf(tokens, '[data-theme="dark"]')],
    ];

    for (const [actual, expected] of pairs) {
      expect(actual.get("--surface")).toBeDefined();
      for (const [name, value] of actual) {
        expect(`${name}: ${value}`).toBe(`${name}: ${expected.get(name)}`);
      }
    }
  });

  it("Code has no gray palette", () => {
    const files = globSync("**/*.{ts,tsx}", { cwd: source }).filter(
      (file) => !/\.spec\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(50);

    const gray = files.filter((file) =>
      readFileSync(path.join(source, file), "utf8").includes("zinc-"),
    );
    expect(gray).toEqual([]);
  });
});
