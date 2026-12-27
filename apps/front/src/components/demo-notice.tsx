import type { ReactNode } from "react";
import { MUTED } from "./styles";

/** For a part with demo data: the back app has no endpoint for it yet (openspec changes 261223-1515, RA8, and 261226-1414, NS7). */
export function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <p role="note" className={MUTED}>
      {children}
    </p>
  );
}
