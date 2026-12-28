import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ROUTE_ACCESS } from "./routes";

// Unit test of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

const appFolder = fileURLToPath(new URL("../app", import.meta.url));

/** `(protected)/vacancies/[id]/page.tsx` gives `/vacancies/[id]`: a route group is not in the URL. */
function pathOf(file: string): string {
  const parts = file
    .split(/[\\/]/)
    .slice(0, -1)
    .filter((part) => !/^\(.*\)$/.test(part));
  return `/${parts.join("/")}`;
}

describe("Access level of each page", () => {
  it("Each page has an access level (SEC-01.3)", () => {
    const pages = globSync("**/page.tsx", { cwd: appFolder }).map(pathOf);

    expect(pages.sort()).toEqual(Object.keys(ROUTE_ACCESS).sort());
  });
});
