import { TRACKER } from "./home-content";
import { STATUS_CHIP } from "./home-styles";

/** The list of applications with field names in place of data (openspec change 261223-1353, HL8). */
export function TemplateApplications() {
  return (
    <ul
      aria-label="Template of the application list"
      className="divide-y divide-line rounded-card bg-background px-5 py-2 md:px-6 lg:px-7 lg:py-3"
    >
      {TRACKER.applications.map(({ status, update }) => (
        <li key={status} className="flex flex-col gap-1.5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p>[Vacancy title]</p>
              <p className="text-sm text-muted">[Company name]</p>
            </div>
            <span className={STATUS_CHIP}>{status}</span>
          </div>
          <p className="text-sm text-muted">{update}</p>
        </li>
      ))}
    </ul>
  );
}
