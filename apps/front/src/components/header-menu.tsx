"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface HeaderMenuProps {
  /** The text of the button of the closed menu. */
  label: string;
  /** The text of the button of the open menu. No value: the same text. */
  openLabel?: string;
  /** One letter in a bean badge before the text. Decoration only. */
  badge?: string;
  /**
   * The place of the panel: `dropdown` is a card below the button, `bar` is a full line of the
   * header below the button.
   */
  panel?: "dropdown" | "bar";
  /** The panel: usual links and buttons, so it does not need the role `menu`. */
  children: ReactNode;
}

const PANEL = {
  dropdown:
    "absolute top-14 right-0 w-70 rounded-card border border-line bg-surface p-2",
  bar: "order-last w-full pt-3 pb-2",
};

/** A button of the header that opens a panel (openspec change 261223-1352, SH5). */
export function HeaderMenu({
  label,
  openLabel = label,
  badge,
  panel = "dropdown",
  children,
}: HeaderMenuProps) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    // `contents`: the panel of the bar is an item of the header, so it can have its own line.
    <div ref={menu} className={panel === "bar" ? "contents" : "relative"}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex min-h-11 items-center gap-2 rounded-pill bg-surface-strong ${badge ? "pr-4 pl-2" : "px-5"}`}
      >
        {badge && (
          <span
            aria-hidden="true"
            className="flex h-6.5 w-7.5 items-center justify-center rounded-[58%_42%_46%_54%/52%_60%_40%_48%] bg-accent font-semibold text-on-accent"
          >
            {badge}
          </span>
        )}
        {open ? openLabel : label}
      </button>
      {open && (
        <div
          // The header stays on the next page, so a link must close the panel.
          onClick={(event) => {
            if ((event.target as Element).closest("a")) setOpen(false);
          }}
          className={PANEL[panel]}
        >
          {children}
        </div>
      )}
    </div>
  );
}
