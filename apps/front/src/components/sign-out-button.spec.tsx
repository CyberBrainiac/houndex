// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Providers } from "@/app/providers";
import { getQueryClient } from "@/lib/query-client";
import { endSession } from "@/lib/session/actions";
import { SignOutButton } from "./sign-out-button";

// Unit test of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("@/lib/session/actions", () => ({ endSession: vi.fn() }));

describe("Sign-out", () => {
  it("Sign-out clears the loaded data", async () => {
    getQueryClient().setQueryData(["vacancies"], ["Backend developer"]);
    render(
      <Providers>
        <SignOutButton />
      </Providers>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
    expect(getQueryClient().getQueryData(["vacancies"])).toBeUndefined();
  });
});
