import { safeHttpUrl } from "@repo/shared";
import { TEXT_LINK } from "@/components/styles";
import { SITE_NAMES, type VacancySource } from "./vacancy";

/** The URL is outside data: a URL that is not safe shows only the name (SEC-03.6) (openspec change 261222-0654, VF7). */
function SourceLink({
  source,
  prefix = "",
}: {
  source: VacancySource;
  prefix?: string;
}) {
  const name = SITE_NAMES[source.site];
  const url = safeHttpUrl(source.url);
  if (!url) return <span>{name}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={TEXT_LINK}
    >
      {prefix}
      {name}
    </a>
  );
}

/** The links to the vacancy on each site. */
export function SourceLinks({ sources }: { sources: VacancySource[] }) {
  const [first, ...others] = sources;
  if (!first) return null;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <SourceLink source={first} prefix="Open on " />
      {others.length > 0 && (
        <p>
          Also published on:{" "}
          {others.map((source, i) => (
            <span key={source.url}>
              {i > 0 && ", "}
              <SourceLink source={source} />
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
