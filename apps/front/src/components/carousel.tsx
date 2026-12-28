"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { Paw } from "./paw";

// A loop of cards with a cut card on each side (openspec change 261223-1353, HL4, HL7, HL9).
// Rules: docs/design-system/components/Carousel/README.md.

export interface CarouselProps {
  /** The name of the list for screen readers. */
  label: string;
  /** The word for one card in the labels of the arrows, for example "benefit". */
  itemName: string;
  /** 7 or more: 5 visible cards on a desktop, and one hidden card on each side for the motion. */
  items: readonly { title: string; text: string }[];
  /** The title of the part. The arrows are next to it, and below the cards on a phone. */
  children?: ReactNode;
}

/** A shorter move is a tap. In px. */
const SWIPE = 40;

/** The number of whole cards, the width of a cut card and the gap. */
const SIZES =
  "[--cut:44px] [--gap:16px] [--whole:1] md:[--cut:88px] md:[--gap:20px] md:[--whole:2] lg:[--cut:104px] lg:[--whole:3]";
const CARD_WIDTH =
  "w-[calc((100%-2*var(--cut)-(var(--whole)+1)*var(--gap))/var(--whole))]";
const CARD_PLACE =
  "translate-x-[calc((var(--slot)-1)*(100%+var(--gap))+var(--cut)+var(--gap))]";
const CARD_MOTION =
  "transition-[translate,visibility] duration-400 ease-[cubic-bezier(.2,.7,.3,1)] motion-reduce:transition-none";
const CARD_SHAPES = [
  "rounded-[48px_36px_44px_32px]",
  "rounded-[36px_48px_32px_44px]",
  "rounded-[44px_32px_48px_36px]",
  "rounded-[32px_44px_36px_48px]",
];

/** Slot 0 is the cut card on the left. A phone shows the slots 0-2, a tablet 0-3, a desktop 0-4. */
function visibilityOf(slot: number): string {
  if (slot < 0 || slot > 4) return "invisible";
  if (slot === 4) return "max-lg:invisible";
  return slot === 3 ? "max-md:invisible" : "";
}

function Arrow({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-12 flex-none items-center justify-center rounded-pill bg-surface hover:bg-surface-strong"
    >
      {children}
    </button>
  );
}

export function Carousel({ label, itemName, items, children }: CarouselProps) {
  const count = items.length;
  // The card in slot 1, the first whole card.
  const [first, setFirst] = useState(0);
  const swipeStart = useRef<number | null>(null);
  const move = (step: number) =>
    setFirst((current) => (current + step + count) % count);

  function onPointerDown({ pointerType, clientX }: PointerEvent) {
    // A mouse selects the text of a card. It has the arrows.
    swipeStart.current = pointerType === "mouse" ? null : clientX;
  }
  function onPointerUp({ clientX }: PointerEvent) {
    if (swipeStart.current === null) return;
    const distance = clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(distance) >= SWIPE) move(distance < 0 ? 1 : -1);
  }

  return (
    <div className="grid grid-cols-[minmax(1.5rem,1fr)_minmax(0,68rem)_minmax(1.5rem,1fr)] gap-y-6 md:grid-cols-[minmax(2rem,1fr)_minmax(0,68rem)_minmax(2rem,1fr)] md:gap-y-7 lg:grid-cols-[minmax(3rem,1fr)_minmax(0,68rem)_minmax(3rem,1fr)] lg:gap-y-8">
      <div className="col-start-2 row-start-1">{children}</div>
      <div className="col-start-2 flex items-center justify-between gap-2 max-md:row-start-3 md:row-start-1 md:self-end md:justify-self-end">
        <Arrow label={`Previous ${itemName}`} onClick={() => move(-1)}>
          <LuChevronLeft aria-hidden="true" className="size-5.5" />
        </Arrow>
        <div aria-hidden="true" className="flex gap-1 md:mx-2 md:gap-1.5">
          {items.map(({ title }, i) => (
            <Paw
              key={title}
              className={`size-4.5 ${i % 2 ? "-translate-y-1 rotate-84" : "translate-y-1 rotate-96"} ${i === first ? "text-accent" : "text-line"}`}
            />
          ))}
        </div>
        <Arrow label={`Next ${itemName}`} onClick={() => move(1)}>
          <LuChevronRight aria-hidden="true" className="size-5.5" />
        </Arrow>
      </div>
      <p role="status" className="sr-only">
        {`${itemName.charAt(0).toUpperCase()}${itemName.slice(1)} ${first + 1} of ${count}`}
      </p>
      <ul
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        // The browser scrolls the page up and down. A move to the side is a swipe.
        className={`col-span-3 row-start-2 grid touch-pan-y overflow-clip ${SIZES}`}
      >
        {items.map(({ title, text }, i) => {
          const slot = ((i - first + 2 + count) % count) - 1;
          return (
            <li
              key={title}
              style={{ "--slot": slot } as CSSProperties}
              className={`col-start-1 row-start-1 flex flex-col gap-2 bg-surface p-7 lg:p-8 ${CARD_WIDTH} ${CARD_PLACE} ${CARD_MOTION} ${CARD_SHAPES[i % CARD_SHAPES.length]} ${visibilityOf(slot)}`}
            >
              <h3 className="text-subtitle">{title}</h3>
              <p className="text-pretty text-muted">{text}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
