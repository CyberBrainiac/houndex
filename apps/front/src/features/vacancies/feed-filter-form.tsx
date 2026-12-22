import Form from "next/form";
import Link from "next/link";
import { CtaButton } from "@/components/cta-button";
import { FormField } from "@/components/form-field";
import { CARD, FIELD, TEXT_LINK } from "@/components/styles";
import { MAX_SALARY_USD } from "@/features/search-requests/search-request";
import { paths } from "@/lib/routes";
import type { FeedFilters } from "./feed-filters";
import { STATUS_LABELS, VACANCY_STATUSES } from "./vacancy";

export interface FeedFilterFormProps {
  filters: FeedFilters;
  /** The keywords of all search requests. */
  keywords: string[];
}

/**
 * A `GET` form: the values go to the address (openspec change 261222-0654, VF3).
 * It has no field `page`, so new filters start on page 1.
 */
export function FeedFilterForm({ filters, keywords }: FeedFilterFormProps) {
  const { status, minSalary, keyword } = filters;
  // A link can have a keyword that no search request has.
  const options = new Set(keyword ? [...keywords, keyword] : keywords);
  return (
    <Form action={paths.vacancies} className={CARD}>
      <div className="grid w-full gap-4 sm:grid-cols-3">
        <FormField label="Status">
          {(field) => (
            <select
              {...field}
              name="status"
              defaultValue={status ?? ""}
              className={FIELD}
            >
              <option value="">All</option>
              {VACANCY_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField label="Minimum salary, USD">
          {(field) => (
            <input
              {...field}
              name="minSalary"
              type="number"
              min={1}
              max={MAX_SALARY_USD}
              defaultValue={minSalary ?? ""}
              className={FIELD}
            />
          )}
        </FormField>
        <FormField label="Keyword">
          {(field) => (
            <select
              {...field}
              name="keyword"
              defaultValue={keyword ?? ""}
              className={FIELD}
            >
              <option value="">All</option>
              {[...options].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          )}
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <CtaButton type="submit" size="compact">
          Apply filters
        </CtaButton>
        <Link href={paths.vacancies} className={TEXT_LINK}>
          Clear the filters
        </Link>
      </div>
    </Form>
  );
}
