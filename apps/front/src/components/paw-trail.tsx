import { Paw } from "./paw";

// The success animation (openspec change 261222-1403, DC5).
// Rules: docs/design-system/components/PawTrail/README.md.

/** The place and the size in px, and the angle of each print. A left print has 61°, a right print 73°. */
const PRINTS = [
  { left: 19.7, top: 101.5, size: 34, angle: 73 },
  { left: 76.3, top: 67.3, size: 29, angle: 61 },
  { left: 132.55, top: 58.85, size: 24.5, angle: 73 },
  { left: 173.2, top: 34.2, size: 21, angle: 61 },
  { left: 213.8, top: 28, size: 18, angle: 73 },
];

export interface PawTrailProps {
  /** Starts the animation one time. Set it when a save succeeds. */
  play: boolean;
}

/** Decoration only: put a message with `role="status"` next to it. */
export function PawTrail({ play }: PawTrailProps) {
  return (
    <div
      aria-hidden="true"
      className="relative h-[140px] w-[260px] text-paw-trail"
    >
      {PRINTS.map(({ left, top, size, angle }, i) => (
        <Paw
          key={left}
          className={play ? "absolute animate-paw-stamp" : "absolute"}
          style={{
            left,
            top,
            width: size,
            height: size,
            rotate: `${angle}deg`,
            animationDelay: `${200 + i * 300}ms`,
          }}
        />
      ))}
    </div>
  );
}
