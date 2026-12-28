// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CtaButton, CtaLink } from "./cta-button";

// Unit tests of change 261222-1403. Names come from
// openspec/specs/front-design/spec.md.

afterEach(() => {
  cleanup();
});

describe("Call to action", () => {
  it("CTA shows a paw print", () => {
    render(
      <>
        <CtaButton>Try again</CtaButton>
        <CtaLink href="/">Try again</CtaLink>
      </>,
    );

    for (const role of ["button", "link"]) {
      const cta = screen.getByRole(role, { name: "Try again" });
      expect(cta.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
    }
  });

  it("Click plays the animation", () => {
    const onClick = vi.fn();
    render(<CtaButton onClick={onClick}>Try again</CtaButton>);
    const button = screen.getByRole("button", { name: "Try again" });
    const paw = button.querySelector("svg")!;

    fireEvent.click(button);
    expect(paw.classList.contains("animate-paw-press")).toBe(true);

    fireEvent.animationEnd(paw);
    expect(paw.classList.contains("animate-paw-press")).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("CTA does not send a form by accident", () => {
    render(<CtaButton>Try again</CtaButton>);

    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });

  // Change 261223-1453.
  it("Each size has the same dark fill", () => {
    const sizes = ["large", "regular", "compact"] as const;
    render(
      <>
        {sizes.map((size) => (
          <CtaLink key={size} href="/" size={size}>
            {size}
          </CtaLink>
        ))}
      </>,
    );

    const heights = sizes.map((size) => {
      const classes = [...screen.getByRole("link", { name: size }).classList];
      expect(classes).toContain("bg-action");
      expect(classes).toContain("text-on-action");
      return classes.find((name) => name.startsWith("min-h-"));
    });
    expect(heights).not.toContain(undefined);
    expect(new Set(heights).size).toBe(3);
  });
});
