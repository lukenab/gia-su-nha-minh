"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition, type FormEvent } from "react";

import { usePageT } from "@/features/admin/i18n/client";

import { FilterIcon } from "./icons";
import styles from "./list.module.css";
import { Popover } from "./popover";

/** The current URL with some parameters changed; any change resets the page. */
function useHrefWith() {
  const pathname = usePathname();
  const params = useSearchParams();
  return (changes: Record<string, string | null>, keepPage = false) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!keepPage) next.delete("page");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
}

export type ToolbarFilter = {
  name: string;
  label: string;
  /** Shown when nothing is chosen, e.g. "All goals". */
  allLabel: string;
  options: { value: string; label: string }[];
  /** Left out of the panel, but still shown and removable when a link sets it. */
  chipOnly?: boolean;
};

/**
 * Search, a Filters button and the filters in use. Filters apply as soon as
 * they change; the search applies on Enter, or at once when emptied.
 * Everything lives in the URL, so a filtered list can be shared and the Back
 * button works.
 */
export function ListToolbar({
  searchLabel,
  placeholder,
  filters,
}: {
  searchLabel: string;
  placeholder: string;
  filters: ToolbarFilter[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const hrefWith = useHrefWith();
  const toolbar = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const query = params.get("q") ?? "";
  const t = usePageT().records.list.filter;
  const active = filters.filter((filter) => params.get(filter.name));

  function go(href: string) {
    startTransition(() => router.push(href, { scroll: false }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    go(hrefWith({ q: typeof value === "string" ? value.trim() : null }));
  }

  /** The control just used disappears, so the focus goes to the button. */
  function remove(removed: ToolbarFilter[]) {
    go(hrefWith(Object.fromEntries(removed.map(({ name }) => [name, null]))));
    toolbar.current
      ?.querySelector<HTMLButtonElement>("button[popovertarget]")
      ?.focus();
  }

  return (
    <>
      <div
        ref={toolbar}
        className={styles.toolbar}
        data-pending={pending || undefined}
      >
        <form role="search" className={styles.search} onSubmit={submit}>
          <Search size={15} aria-hidden="true" />
          <input
            key={query}
            type="search"
            name="q"
            defaultValue={query}
            maxLength={60}
            aria-label={searchLabel}
            placeholder={placeholder}
            onChange={(event) => {
              if (query && !event.target.value) go(hrefWith({ q: null }));
            }}
          />
        </form>
        <Popover
          label={t.title}
          triggerClassName={styles.filterButton ?? ""}
          className={styles.filterPanel}
          trigger={
            <>
              <FilterIcon size={17} />
              {t.title}
              {active.length > 0 && (
                <span className={styles.filterCount}>{active.length}</span>
              )}
            </>
          }
        >
          {filters
            .filter((filter) => !filter.chipOnly)
            .map((filter) => (
              <label key={filter.name}>
                {filter.label}
                <select
                  className={styles.filter}
                  value={params.get(filter.name) ?? ""}
                  onChange={(event) =>
                    go(hrefWith({ [filter.name]: event.target.value || null }))
                  }
                >
                  <option value="">{filter.allLabel}</option>
                  {filter.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
        </Popover>
      </div>
      {active.length > 0 && (
        <div className={styles.chips}>
          {active.map((filter) => {
            const value = params.get(filter.name) ?? "";
            const text =
              filter.options.find((option) => option.value === value)?.label ??
              value;
            return (
              <button
                key={filter.name}
                type="button"
                className={styles.filterChip}
                aria-label={t.remove(`${filter.label}: ${text}`)}
                onClick={() => remove([filter])}
              >
                {filter.label}: <strong>{text}</strong>
                <X size={14} aria-hidden="true" />
              </button>
            );
          })}
          <button
            type="button"
            className={styles.clear}
            onClick={() => remove(active)}
          >
            {t.clear}
          </button>
        </div>
      )}
    </>
  );
}

/** Table footer: the visible range, rows per page and previous/next. */
export function ListPager({
  first,
  last,
  total,
  page,
  pages,
  size,
  sizes,
  noun,
}: {
  first: number;
  last: number;
  total: number;
  page: number;
  pages: number;
  size: number;
  sizes: readonly number[];
  noun: [singular: string, plural: string];
}) {
  const router = useRouter();
  const hrefWith = useHrefWith();
  const [, startTransition] = useTransition();
  const t = usePageT().records.pager;
  const word = total === 1 ? noun[0] : noun[1];

  return (
    <div className={styles.pager}>
      <p>{total ? t.range(first, last, total, word) : `0 ${noun[1]}`}</p>
      {sizes.length > 1 && (
        <label className={styles.pageSize}>
          {t.size}
          <select
            value={size}
            onChange={(event) =>
              startTransition(() =>
                router.push(
                  hrefWith({
                    size:
                      event.target.value === String(sizes[0])
                        ? null
                        : event.target.value,
                  }),
                  { scroll: false },
                ),
              )
            }
          >
            {sizes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      )}
      <nav className={styles.pageNav} aria-label={t.label}>
        <span>{t.page(page, pages)}</span>
        {page > 1 ? (
          <Link
            href={hrefWith({ page: String(page - 1) }, true)}
            aria-label={t.previous}
            rel="prev"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </Link>
        ) : (
          <span aria-hidden="true" className={styles.pageDisabled}>
            <ChevronLeft size={16} />
          </span>
        )}
        {page < pages ? (
          <Link
            href={hrefWith({ page: String(page + 1) }, true)}
            aria-label={t.next}
            rel="next"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <span aria-hidden="true" className={styles.pageDisabled}>
            <ChevronRight size={16} />
          </span>
        )}
      </nav>
    </div>
  );
}
