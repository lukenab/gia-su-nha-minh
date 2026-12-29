"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { usePageT } from "@/features/admin/i18n/client";

import styles from "./list.module.css";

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
