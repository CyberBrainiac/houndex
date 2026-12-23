// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderFeature, startMockBackApp } from "@/test/feature-test-utils";
import { failure, type MockBackApp } from "@/test/mock-back-app";
import { V4, VACANCY_STORE } from "@/test/vacancy-test-data";
import { ApplicationList } from "./application-list";
import { parseFeedFilters } from "./feed-filters";
import { VacancyDetails } from "./vacancy-details";
import { VacancyFeed } from "./vacancy-feed";

// Unit tests of change 261223-1515. Names come from
// openspec/specs/vacancy-pages/spec.md.

let backApp: MockBackApp;

/** The queries of the requests of the route, for example `GET /vacancies`. */
function queriesOf(route: string): Record<string, string>[] {
  return backApp.requests
    .filter(({ method, path }) => `${method} ${path}` === route)
    .map(({ query }) => Object.fromEntries(query));
}

beforeEach(() => {
  backApp = startMockBackApp(VACANCY_STORE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Requests of the vacancy pages", () => {
  it("Feed sends the filters", async () => {
    renderFeature(
      <VacancyFeed
        filters={parseFeedFilters({
          status: "applied",
          minSalary: "2000",
          keyword: "next.js",
          page: "2",
        })}
      />,
    );
    await screen.findByText("No vacancies match the filters.");

    expect(queriesOf("GET /vacancies")).toEqual([
      {
        take: "20",
        skip: "20",
        status: "applied",
        minSalary: "2000",
        keyword: "next.js",
      },
    ]);
  });

  it("Feed with no filter sends only the page", async () => {
    renderFeature(<VacancyFeed filters={parseFeedFilters({})} />);
    await screen.findByText("3 vacancies");

    expect(queriesOf("GET /vacancies")).toEqual([{ take: "20", skip: "0" }]);
  });

  it("Status goes to the back app", async () => {
    renderFeature(<VacancyDetails id={3} />);
    fireEvent.change(await screen.findByLabelText("Status"), {
      target: { value: "applied" },
    });
    await waitFor(() =>
      expect(backApp.data.vacancies[2].status).toBe("applied"),
    );

    const puts = backApp.requests.filter(({ method }) => method === "PUT");
    expect(puts).toHaveLength(1);
    expect(puts[0]).toMatchObject({
      path: "/vacancies/3/status",
      body: { status: "applied" },
    });
  });

  it("All pages of the applications", async () => {
    backApp = startMockBackApp({
      ...VACANCY_STORE,
      vacancies: Array.from({ length: 150 }, (_, i) => ({ ...V4, id: i + 1 })),
    });
    renderFeature(<ApplicationList />);

    expect(
      await screen.findByText("Applied (150)", {}, { timeout: 5000 }),
    ).toBeDefined();
    expect(queriesOf("GET /applications")).toEqual([
      { take: "100", skip: "0" },
      { take: "100", skip: "100" },
    ]);
  });

  it("Vacancy of another customer (SEC-01.2)", async () => {
    // The log of a failed call is checked in api-log.spec.ts.
    vi.spyOn(console, "warn").mockImplementationOnce(() => {});
    backApp.answer(
      "GET /vacancies/8",
      failure(404, "RESOURCE_NOT_FOUND", "Vacancy 8 not found"),
    );
    renderFeature(<VacancyDetails id={8} />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Vacancy 8 not found",
    );
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
