// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import { V1, VACANCY_STORE } from "@/test/vacancy-test-data";
import { listVacancies } from "./vacancies.api";
import { VacancyFeed } from "./vacancy-feed";

// Unit tests of the changes 261222-0654, 261222-0655 and 261223-1516. Names come from
// openspec/specs/vacancy-pages/spec.md.

vi.mock("./vacancies.api", { spy: true });

/** The titles of the cards on the screen. */
async function cardTitles(): Promise<(string | null)[]> {
  await screen.findAllByRole("article");
  return screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
}

function hrefOf(name: string): string | null {
  return screen.getByRole("link", { name }).getAttribute("href");
}

const FEED_TITLES = [
  "React developer",
  "Next.js developer",
  "Frontend developer",
];

beforeEach(() => {
  startMockBackApp(VACANCY_STORE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Feed page", () => {
  it("Feed shows the vacancies", async () => {
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);

    expect(screen.getByText("Loading…")).toBeDefined();
    expect(await screen.findByText("3 vacancies")).toBeDefined();
    expect(await cardTitles()).toEqual(FEED_TITLES);
  });

  it("Feed does not load", async () => {
    vi.mocked(listVacancies).mockRejectedValueOnce(networkError());
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);

    expect((await screen.findByRole("alert")).textContent).toContain(
      NETWORK_ERROR_TEXT,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await cardTitles()).toEqual(FEED_TITLES);
  });
});

describe("Empty feed", () => {
  it("Customer has no search request", async () => {
    startMockBackApp({ ...VACANCY_STORE, searchRequests: [] });
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);

    expect(
      await screen.findByText("You have no search requests."),
    ).toBeDefined();
    expect(hrefOf("Create a search request")).toBe("/search-requests/new");
  });

  it("Filters match no vacancy", async () => {
    renderFeature(<VacancyFeed filters={{ status: "offer", page: 1 }} />);

    expect(
      await screen.findByText("No vacancies match the filters."),
    ).toBeDefined();
    expect(hrefOf("Clear the filters")).toBe("/vacancies");
  });

  it("Search found no vacancy", async () => {
    startMockBackApp({ ...VACANCY_STORE, vacancies: [] });
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);

    expect(
      await screen.findByText(
        "No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.",
      ),
    ).toBeDefined();
  });

  it("Search runs and found no vacancy yet", async () => {
    startMockBackApp({
      ...VACANCY_STORE,
      vacancies: [],
      searchProgress: [
        { site: "djinni", state: "searching", queriesDone: 1, queriesTotal: 4 },
        { site: "dou", state: "done", queriesDone: 4, queriesTotal: 4 },
      ],
    });
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);

    expect(await screen.findByText("No vacancies yet.")).toBeDefined();
    expect(screen.queryByText(/at 10:00 and 18:00 Kyiv time/)).toBeNull();
  });
});

describe("Pages of the feed", () => {
  it("Middle page has 2 links", async () => {
    startMockBackApp({
      ...VACANCY_STORE,
      vacancies: Array.from({ length: 45 }, (_, i) => ({ ...V1, id: i + 1 })),
    });
    renderFeature(<VacancyFeed filters={{ keyword: "react", page: 2 }} />);

    expect(await screen.findByText("Page 2 of 3")).toBeDefined();
    expect(screen.getAllByRole("article")).toHaveLength(20);
    expect(hrefOf("Previous page")).toBe("/vacancies?keyword=react");
    expect(hrefOf("Next page")).toBe("/vacancies?keyword=react&page=3");
  });

  it("One page has no page links", async () => {
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);
    await cardTitles();

    expect(screen.queryByRole("link", { name: "Previous page" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Next page" })).toBeNull();
  });

  it("Page after the last page", async () => {
    renderFeature(<VacancyFeed filters={{ page: 9 }} />);

    expect(
      await screen.findByText("This page has no vacancies."),
    ).toBeDefined();
    expect(hrefOf("Open the first page")).toBe("/vacancies");
  });
});

describe("Button that hides a vacancy", () => {
  it("Customer hides a vacancy", async () => {
    renderFeature(<VacancyFeed filters={{ page: 1 }} />);
    const [card] = await screen.findAllByRole("article");
    fireEvent.click(
      within(card).getByRole("button", { name: "Not interested" }),
    );

    expect(await screen.findByText("2 vacancies")).toBeDefined();
    expect(await cardTitles()).toEqual(FEED_TITLES.slice(1));
  });

  it("Hidden vacancy has no button", async () => {
    renderFeature(
      <VacancyFeed filters={{ status: "not_interested", page: 1 }} />,
    );

    expect(await cardTitles()).toEqual(["React Native developer"]);
    expect(screen.queryByRole("button", { name: "Not interested" })).toBeNull();
  });
});
