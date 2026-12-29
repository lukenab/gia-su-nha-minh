/*
 * Building blocks for the admin list pages (requests, tutors, connections):
 * status tabs with counts, the table frame, column heads, tags, two-line
 * cells and relative times. Server components; the interactive parts are in list-controls.tsx.
 */
import type { ReactNode } from "react";

import type { AdminLocale } from "@/features/admin/i18n/locale";

import { formatDateTime } from "@/shared/lib/format";

import type { IconProps } from "./icons";

import { IntentLink } from "./intent-link";
import styles from "./list.module.css";

export { styles as listStyles };

export type ListTab = {
  key: string;
  label: string;
  count: number;
  href: string;
  active: boolean;
};

export function ListTabs({ label, tabs }: { label: string; tabs: ListTab[] }) {
  return (
    <nav className={styles.tabs} aria-label={label}>
      {tabs.map((tab) => (
        <IntentLink
          key={tab.key}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          scroll={false}
        >
          {tab.label}
          <span className={styles.tabCount}>{tab.count}</span>
        </IntentLink>
      ))}
    </nav>
  );
}

/** Toolbar, table and footer in one bordered frame. */
export function ListFrame({
  toolbar,
  notice,
  children,
  footer,
}: {
  toolbar: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className={styles.frame}>
      {toolbar}
      {notice}
      <div className={styles.tableWrap}>{children}</div>
      {footer}
    </section>
  );
}

type IconType = (props: IconProps) => ReactNode;

/** A column heading with its icon. */
export function ColumnHead({
  icon: Icon,
  end,
  children,
}: {
  icon: IconType;
  end?: boolean;
  children: ReactNode;
}) {
  return (
    <th scope="col" className={end ? styles.end : undefined}>
      <span className={styles.columnHead}>
        <Icon size={17} />
        {children}
      </span>
    </th>
  );
}

/**
 * The first cell of a row: a link that covers the whole row, so a click
 * anywhere opens the record while keyboard users still tab to one link.
 */
export function PrimaryCell({
  href,
  title,
  subtitle,
  icon: Icon,
}: {
  href: string;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: IconType;
}) {
  const text = (
    <span className={styles.primary}>
      <IntentLink href={href} className={styles.rowLink}>
        {title}
      </IntentLink>
      {subtitle && <span className={styles.code}>{subtitle}</span>}
    </span>
  );
  if (!Icon) return text;
  return (
    <span className={styles.withTile}>
      <span className={styles.tile}>
        <Icon size={18} />
      </span>
      {text}
    </span>
  );
}

const subjectTones: Record<string, string> = {
  communication: "tagBlue",
  ielts: "tagPurple",
  toeic: "tagTeal",
  vstep: "tagPink",
  foundation: "tagGreen",
  work: "tagOlive",
};

/** Learning goals or teaching areas, each with its own fixed colour. */
export function SubjectTags({
  values,
  label,
  max = 2,
}: {
  values: readonly string[];
  label: (value: string) => string;
  max?: number;
}) {
  const rest = values.length - max;
  return (
    <span className={styles.tags}>
      {values.slice(0, max).map((value) => (
        <span
          key={value}
          className={`${styles.tag} ${styles[subjectTones[value] ?? "tagNeutral"]}`}
        >
          {label(value)}
        </span>
      ))}
      {rest > 0 && (
        <span
          className={`${styles.tag} ${styles.tagNeutral}`}
          title={values.slice(max).map(label).join(", ")}
        >
          +{rest}
        </span>
      )}
    </span>
  );
}

/** A tag for the connection fee. */
export function FeeTag({
  paid,
  children,
}: {
  paid: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`${styles.tag} ${paid ? styles.tagGreen : styles.tagAttention}`}
    >
      {children}
    </span>
  );
}

/** A tutor or team member named in a row: outlined, with a small icon. */
export function PersonChip({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: IconType;
  tone: "blue" | "green";
  title?: string;
  children: ReactNode;
}) {
  return (
    <span className={styles.chip} title={title}>
      <span className={tone === "blue" ? styles.tagBlue : styles.tagGreen}>
        <Icon size={15} />
      </span>
      {children}
    </span>
  );
}

export function TwoLine({ main, sub }: { main: ReactNode; sub?: ReactNode }) {
  return (
    <span className={styles.twoLine}>
      <span>{main}</span>
      {sub && <span className={styles.sub}>{sub}</span>}
    </span>
  );
}

export function Empty({ children = "—" }: { children?: ReactNode }) {
  return <span className={styles.empty}>{children}</span>;
}

/** The time a list page is rendered, shared by every row on it. */
export function renderTime() {
  return Date.now();
}

/** "5 days ago", with the exact time on hover. */
export function Ago({
  value,
  now,
  locale = "en",
}: {
  value: Date | string | null | undefined;
  now: number;
  locale?: AdminLocale;
}) {
  if (!value) return <Empty />;
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const date = new Date(value);
  const minutes = Math.round((date.getTime() - now) / 60_000);
  let text: string;
  if (Math.abs(minutes) < 60) text = relative.format(minutes, "minute");
  else if (Math.abs(minutes) < 1440)
    text = relative.format(Math.round(minutes / 60), "hour");
  else if (Math.abs(minutes) < 43_200)
    text = relative.format(Math.round(minutes / 1440), "day");
  else text = formatDateTime(date).split(",")[0] ?? "";
  return (
    <time
      className={styles.ago}
      dateTime={date.toISOString()}
      title={formatDateTime(date)}
    >
      {text}
    </time>
  );
}

export function ListEmpty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.listEmpty}>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
