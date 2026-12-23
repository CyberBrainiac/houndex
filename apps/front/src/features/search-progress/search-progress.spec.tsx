// @vitest-environment jsdom
import type { SiteSearchProgress } from "@repo/shared";
import { act, cleanup, screen } from "@testing-library/react";
import { VacancyFeed } from "@/features/vacancies/vacancy-feed";
import { renderFeature, startMockBackApp } from "@/test/feature-test-utils";
import { failure, type MockBackApp, type MockData } from "@/test/mock-back-app";
import { V1, VACANCY_STORE } from "@/test/vacancy-test-data";

// Unit tests of change 261223-1516. Names come from
// openspec/changes/261223-1516-search-progress/specs/vacancy-pages/spec.md.

const RUNS_TEXT = "Houndex searches the sites now. New vacancies show here.";
/** The titles of V1, V3 and V4. */
const FEED_TITLES = [
  "React developer",
  "Next.js developer",
  "Frontend developer",
];

const DOU: SiteSearchProgress = {
  site: "dou",
  state: "done",
  queriesDone: 4,
  queriesTotal: 4,
};
/** `searching` and `done` of the delta. */
const SEARCHING: SiteSearchProgress[] = [
  { site: "djinni", state: "searching", queriesDone: 1, queriesTotal: 4 },
  DOU,
];
const DONE: SiteSearchProgress[] = [
  { site: "djinni", state: "done", queriesDone: 4, queriesTotal: 4 },
  DOU,
];

/** Opens `/vacancies` and waits for the responses of the mock back app. */
async function openFeed(data: Partial<MockData>): Promise<MockBackApp> {
  const app = startMockBackApp({ ...VACANCY_STORE, ...data });
  renderFeature(<VacancyFeed filters={{ page: 1 }} />);
  await pass(20);
  return app;
}

function pass(ms: number): Promise<unknown> {
  return act(() => vi.advanceTimersByTimeAsync(ms));
}

/** The number of requests of the route, for example `/vacancies`. */
function countOf(app: MockBackApp, path: string): number {
  return app.requests.filter((request) => request.path === path).length;
}

function cardTitles(): (string | null)[] {
  return screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Search progress on the feed", () => {
  it("Feed shows the running search", async () => {
    await openFeed({ searchProgress: SEARCHING });

    const status = screen.getByText(RUNS_TEXT).closest("[role=status]");
    expect(status?.textContent).toContain("Djinni: 1 of 4 searches done");
    expect(status?.textContent).toContain("DOU: 4 of 4 searches done");
  });

  it("New vacancies show with no reload", async () => {
    const app = await openFeed({ vacancies: [], searchProgress: SEARCHING });
    expect(cardTitles()).toEqual([]);
    app.data.vacancies = [V1];
    app.data.searchProgress = DONE;

    await pass(3_020);

    expect(cardTitles()).toEqual(["React developer"]);
    expect(screen.queryByText(RUNS_TEXT)).toBeNull();
  });

  it("Requests stop after the search", async () => {
    const app = await openFeed({ searchProgress: DONE });

    await pass(30_000);

    expect(countOf(app, "/search-progress")).toBe(1);
    expect(countOf(app, "/vacancies")).toBe(1);
    expect(screen.queryByText(/searches done/)).toBeNull();
  });

  it("Site with a failed search", async () => {
    await openFeed({
      searchProgress: [
        { site: "djinni", state: "failed", queriesDone: 0, queriesTotal: 4 },
        DOU,
      ],
    });

    expect(
      screen.getByText(
        "The last search on Djinni did not work. Houndex searches again at 10:00 and 18:00 Kyiv time.",
      ),
    ).toBeDefined();
    expect(cardTitles()).toEqual(FEED_TITLES);
  });

  it("Progress does not load", async () => {
    const app = startMockBackApp(VACANCY_STORE);
    app.answer(
      "GET /search-progress",
      failure(500, "INTERNAL_SERVER_ERROR", "Internal Server Error"),
    );
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);
    // The API layer sends a failed GET request again.
    await pass(20_000);

    expect(countOf(app, "/search-progress")).toBeGreaterThan(0);
    expect(cardTitles()).toEqual(FEED_TITLES);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Customer with no search request sends no progress request", async () => {
    const app = await openFeed({ searchRequests: [] });

    expect(screen.getByText("You have no search requests.")).toBeDefined();
    expect(countOf(app, "/search-progress")).toBe(0);
  });
});
