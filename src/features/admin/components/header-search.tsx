"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useT } from "@/features/admin/i18n/client";

import styles from "./admin.module.css";
import { SearchIcon } from "./icons";

/**
 * Searches requests, tutor profiles and connections by code or name. On
 * narrow screens it collapses to an icon that expands over the header.
 */
export function HeaderSearch() {
  const t = useT().shell.search;
  const params = useSearchParams();
  // List pages use `q` for their own filter, so only the results page fills it in.
  const query =
    usePathname() === "/admin/search" ? (params.get("q") ?? "") : "";
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (expanded) inputRef.current?.focus();
  }, [expanded]);

  return (
    <form
      role="search"
      action="/admin/search"
      method="get"
      className={`${styles.headerSearch} ${expanded ? styles.headerSearchExpanded : ""}`}
    >
      <button
        type="button"
        className={`${styles.iconButton} ${styles.headerControl} ${styles.headerSearchToggle}`}
        aria-label={t.open}
        aria-expanded={expanded}
        onClick={() => setExpanded(true)}
      >
        <SearchIcon />
      </button>
      <label className={styles.headerSearchField}>
        <SearchIcon size={17} />
        <input
          ref={inputRef}
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={60}
          aria-label={t.label}
          placeholder={t.placeholder}
          onKeyDown={(event) => {
            if (event.key === "Escape") setExpanded(false);
          }}
          onBlur={() => setExpanded(false)}
        />
      </label>
    </form>
  );
}
