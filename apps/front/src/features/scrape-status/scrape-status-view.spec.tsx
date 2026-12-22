// @vitest-environment jsdom
import type { ScrapeSiteStatus, ScrapeStatus } from "@repo/shared";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
} from "@/test/feature-test-utils";
import { getScrapeStatus } from "./scrape-status.api";
import { ScrapeStatusView } from "./scrape-status-view";

// Unit tests of change 261222-0658. Names come from
// openspec/specs/admin-pages/spec.md.

vi.mock("./scrape-status.api", () => ({ getScrapeStatus: vi.fn() }));

const IDLE: ScrapeSiteStatus = {
  site: "dou",
  state: "idle",
  runId: null,
  kind: null,
  queriesDone: null,
  queriesTotal: null,
  currentQuery: null,
  pages: null,
  found: null,
  newCount: null,
  startedAt: null,
  heartbeatAt: null,
  finishedAt: null,
  durationSeconds: null,
  errorKind: null,
};

/** "The test status" of the delta. */
const STATUS: ScrapeStatus = {
  cycle: {
    id: 7,
    startedAt: "2026-12-22T16:00:00Z",
    deadlineAt: "2026-12-22T16:50:00Z",
    state: "running",
  },
  sites: [
    {
      ...IDLE,
      site: "djinni",
      state: "running",
      queriesDone: 2,
      queriesTotal: 3,
      currentQuery: "react",
      found: 40,
      newCount: 5,
      startedAt: "2026-12-22T16:00:00Z",
      durationSeconds: 245,
    },
    IDLE,
  ],
};

/** The cells of the row of the site, with no name of the site. */
async function cellsOf(site: string): Promise<(string | null)[]> {
  const header = await screen.findByRole("rowheader", { name: site });
  return within(header.closest("tr")!)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}

beforeEach(() => {
  vi.mocked(getScrapeStatus).mockReset().mockResolvedValue(STATUS);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Scrape status page", () => {
  it("Cycle and sites", async () => {
    renderFeature(<ScrapeStatusView />);

    expect(await cellsOf("Djinni")).toEqual([
      "Running",
      "2 of 3",
      "react",
      "40",
      "5",
      "22 Dec 2026, 18:00",
      "4 min 5 s",
      "–",
    ]);
    expect(await cellsOf("DOU")).toEqual([
      "No run yet",
      ...Array.from({ length: 7 }, () => "–"),
    ]);
    expect(
      screen.getByText("Last cycle: 22 Dec 2026, 18:00. State: Running."),
    ).toBeDefined();
  });

  it("No cycle yet", async () => {
    vi.mocked(getScrapeStatus).mockResolvedValue({ ...STATUS, cycle: null });
    renderFeature(<ScrapeStatusView />);

    expect(await screen.findByText("No cycle yet.")).toBeDefined();
  });

  it("Site with an error", async () => {
    vi.mocked(getScrapeStatus).mockResolvedValue({
      ...STATUS,
      sites: [{ ...IDLE, state: "blocked", errorKind: "block" }],
    });
    renderFeature(<ScrapeStatusView />);

    const cells = await cellsOf("DOU");
    expect(cells[0]).toBe("Blocked by the site");
    expect(cells.at(-1)).toBe("block");
  });
});

describe("New load of the scrape status", () => {
  it("Page loads the status again", async () => {
    vi.useFakeTimers();
    renderFeature(<ScrapeStatusView />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByRole("rowheader", { name: "Djinni" })).toBeDefined();
    expect(getScrapeStatus).toHaveBeenCalledTimes(1);

    await act(() => vi.advanceTimersByTimeAsync(30_000));

    expect(getScrapeStatus).toHaveBeenCalledTimes(2);
  });

  it("Admin loads the status again", async () => {
    renderFeature(<ScrapeStatusView />);
    await cellsOf("Djinni");

    fireEvent.click(screen.getByRole("button", { name: "Load again" }));

    await waitFor(() => expect(getScrapeStatus).toHaveBeenCalledTimes(2));
  });

  it("Later load fails", async () => {
    renderFeature(<ScrapeStatusView />);
    await cellsOf("Djinni");
    vi.mocked(getScrapeStatus).mockRejectedValueOnce(networkError());

    fireEvent.click(screen.getByRole("button", { name: "Load again" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      NETWORK_ERROR_TEXT,
    );
    expect(await cellsOf("Djinni")).toHaveLength(8);
  });
});
