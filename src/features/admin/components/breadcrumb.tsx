"use client";

import Link from "next/link";
import { createContext, use, useEffect, useState, type ReactNode } from "react";

import styles from "./admin.module.css";
import { ChevronRightIcon } from "./icons";

export type Crumb = { label: string; href?: string };

const SetTrailContext = createContext<(trail: Crumb[]) => void>(() => {});
const TrailContext = createContext<Crumb[]>([]);

/** Lets a record page tell the header what it shows. */
export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [trail, setTrail] = useState<Crumb[]>([]);
  return (
    <SetTrailContext value={setTrail}>
      <TrailContext value={trail}>{children}</TrailContext>
    </SetTrailContext>
  );
}

/** Adds the open record, and its parent record if any, to the breadcrumb. */
export function RecordCrumbs({
  parent,
  label,
}: {
  parent: { label: string; href: string };
  label: string;
}) {
  const setTrail = use(SetTrailContext);
  const { label: parentLabel, href } = parent;
  useEffect(() => {
    setTrail([{ label: parentLabel, href }, { label }]);
    return () => setTrail([]);
  }, [setTrail, parentLabel, href, label]);
  return null;
}

/**
 * Where the open page sits: group, page, then the record. `heading` makes the
 * page name the `h1`, for translated pages, which have none of their own.
 */
export function Breadcrumb({
  label,
  group,
  page,
  isPageOpen,
  heading,
}: {
  label: string;
  group?: string;
  page: { label: string; href: string };
  /** False on a record below the page: its name then links back to the list. */
  isPageOpen: boolean;
  heading: boolean;
}) {
  const trail = use(TrailContext);
  // The list itself is already there as `page`.
  const records = isPageOpen ? [] : trail.filter((c) => c.href !== page.href);
  return (
    <nav className={styles.breadcrumb} aria-label={label}>
      <ol>
        {group && (
          <li className={styles.crumbGroup}>
            {group}
            <ChevronRightIcon size={15} />
          </li>
        )}
        <li className={styles.crumbPage}>
          {!isPageOpen ? (
            <Link href={page.href}>{page.label}</Link>
          ) : heading ? (
            <h1 aria-current="page">{page.label}</h1>
          ) : (
            <span aria-current="page">{page.label}</span>
          )}
        </li>
        {records.map(({ label: name, href }) => (
          <li key={href ?? "current"} className={styles.crumbRecord}>
            <ChevronRightIcon size={15} />
            {href ? (
              <Link href={href}>{name}</Link>
            ) : (
              <span aria-current="page">{name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
