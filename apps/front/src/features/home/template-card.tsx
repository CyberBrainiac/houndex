import { STATUS_CHIP } from "./home-styles";

/** A card behind the first one: only its top shows. */
function CardBehind({ site, className }: { site: string; className: string }) {
  return (
    <div
      className={`-mb-5 flex justify-between gap-3 rounded-card border border-line bg-surface px-6 pt-4 pb-9 ${className}`}
    >
      <p>[Vacancy title]</p>
      <p className="text-muted">{site}</p>
    </div>
  );
}

/**
 * A vacancy card with field names in place of data. It has no link, because it opens nothing
 * (openspec change 261223-1353, HL2).
 */
export function TemplateCard() {
  return (
    <div>
      <div aria-hidden="true">
        <CardBehind site="Happy Monday" className="mx-6 md:mx-8 lg:mx-12" />
        <CardBehind site="DOU" className="mx-3 md:mx-4 lg:mx-6" />
      </div>
      <article className="relative flex flex-col gap-4 rounded-card border border-line bg-background p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-subtitle">[Vacancy title]</p>
            <p>[Company name]</p>
          </div>
          <span className={STATUS_CHIP}>New</span>
        </div>
        <p>[Salary], [city or remote]</p>
        <p className="text-sm text-muted">
          Published: [date]. Checked: [date and time].
        </p>
        <div>
          <p>Open on Djinni</p>
          <p>Also published on: DOU</p>
        </div>
      </article>
    </div>
  );
}
