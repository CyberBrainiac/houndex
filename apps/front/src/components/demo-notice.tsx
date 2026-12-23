import { MUTED } from "./styles";

/** For a page with demo data: the back app has no endpoint for it yet (openspec change 261223-1515, RA8). */
export function DemoNotice() {
  return (
    <p role="note" className={MUTED}>
      Demo data: Houndex does not save the changes on this page yet.
    </p>
  );
}
