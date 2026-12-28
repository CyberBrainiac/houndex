// @vitest-environment jsdom
import {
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
  startMockBackApp,
} from "@/test/feature-test-utils";
import type { MockBackApp } from "@/test/mock-back-app";
import { VACANCY_STORE } from "@/test/vacancy-test-data";
import { setVacancyStatus } from "./vacancies.api";
import { VacancyDetails } from "./vacancy-details";

// Unit tests of the changes 261222-0655 and 261223-0746. Names come from
// openspec/specs/vacancy-pages/spec.md.

vi.mock("./vacancies.api", { spy: true });

/** Opens the page of V3 and gives its control. */
async function openControl() {
  renderFeature(<VacancyDetails id={3} />);
  return screen.findByLabelText<HTMLSelectElement>("Status");
}

let backApp: MockBackApp;

beforeEach(() => {
  backApp = startMockBackApp(VACANCY_STORE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Status control", () => {
  it("Customer sets a status", async () => {
    const control = await openControl();
    fireEvent.change(control, { target: { value: "applied" } });

    await waitFor(() => expect(control.disabled).toBe(true));
    await waitFor(() => expect(control.disabled).toBe(false));
    expect(control.value).toBe("applied");
    expect(backApp.data.vacancies.find(({ id }) => id === 3)?.status).toBe(
      "applied",
    );
  });

  it("Control has the statuses of a customer", async () => {
    expect(
      within(await openControl())
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Viewed",
      "Applied",
      "HR interview",
      "Test task",
      "Tech interview",
      "C level interview",
      "Offer",
      "Rejected",
      "Not interested",
    ]);
  });

  it("Status does not save", async () => {
    vi.mocked(setVacancyStatus).mockRejectedValueOnce(networkError());
    const control = await openControl();
    fireEvent.change(control, { target: { value: "applied" } });

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(control.value).toBe("viewed");
  });
});
