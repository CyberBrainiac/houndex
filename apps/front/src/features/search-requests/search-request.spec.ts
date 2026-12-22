import { parseSearchRequestForm } from "./search-request";

// Unit tests of change 261222-0653. Names come from
// openspec/specs/search-request-pages/spec.md.

function parse(fields: {
  keywords?: string;
  excludeWords?: string;
  minSalaryUsd?: string;
}) {
  const form = new FormData();
  form.set("keywords", fields.keywords ?? "react");
  form.set("excludeWords", fields.excludeWords ?? "");
  form.set("minSalaryUsd", fields.minSalaryUsd ?? "");
  return parseSearchRequestForm(form);
}

/** `count` different words, one on each line. */
function lines(count: number): string {
  return Array.from({ length: count }, (_, i) => `word${i}`).join("\n");
}

describe("Checks of the search request form", () => {
  it("Form values become a search request", () => {
    expect(
      parse({
        keywords: "React\nreact\n\r\nnext.js",
        excludeWords: "Senior  dev",
      }),
    ).toEqual({
      data: {
        keywords: ["React", "next.js"],
        excludeWords: ["Senior dev"],
        minSalaryUsd: null,
      },
    });
  });

  it("No keyword", () => {
    expect(parse({ keywords: "" })).toEqual({
      errors: { keywords: "Write one keyword or more." },
    });
  });

  it("Too many entries", () => {
    expect(parse({ keywords: lines(11), excludeWords: lines(21) })).toEqual({
      errors: {
        keywords: "Write 10 keywords or fewer.",
        excludeWords: "Write 20 words or fewer.",
      },
    });
  });

  it("Entry is too long", () => {
    expect(parse({ keywords: "a".repeat(61) })).toEqual({
      errors: { keywords: "Write 60 characters or fewer on each line." },
    });
  });

  it("Wrong salary", () => {
    for (const minSalaryUsd of ["0", "12.5", "1000001"]) {
      expect(parse({ minSalaryUsd })).toEqual({
        errors: {
          minSalaryUsd:
            "Write a whole number from 1 to 1000000, or leave the field empty.",
        },
      });
    }
  });
});
