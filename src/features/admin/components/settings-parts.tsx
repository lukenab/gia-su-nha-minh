"use client";

import type { ReactNode } from "react";

import { useT } from "@/features/admin/i18n/client";

import styles from "./settings.module.css";

/** Ids a control uses to be named and described by its row. */
export const rowLabels = (id: string) => ({
  "aria-labelledby": `${id}-title`,
  "aria-describedby": `${id}-hint`,
});

/** A titled group of rows. */
export function SettingsCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.card}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** Title and description on the left, the control on the right. */
export function SettingRow({
  id,
  title,
  hint,
  pending = false,
  compact = false,
  more,
  children,
}: {
  id: string;
  title: string;
  hint?: ReactNode;
  /** Shown but not available yet. */
  pending?: boolean;
  /** Keeps a small control beside the text on phones. */
  compact?: boolean;
  /** Full-width content under the row. */
  more?: ReactNode;
  children?: ReactNode;
}) {
  const t = useT().settings;
  return (
    <div className={`${styles.row} ${compact ? styles.compact : ""}`}>
      <div className={styles.rowText}>
        <span className={styles.rowTitle} id={`${id}-title`}>
          {title} {pending && <span className={styles.tag}>{t.pending}</span>}
        </span>
        {hint && (
          <span className={styles.rowHint} id={`${id}-hint`}>
            {hint}
          </span>
        )}
      </div>
      {children && <div className={styles.rowControl}>{children}</div>}
      {more}
    </div>
  );
}

export function Segmented<T extends string | number>({
  id,
  value,
  options,
  onChange,
  disabled,
}: {
  /** The row's id, which names the group. */
  id: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange?: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className={styles.segment} role="radiogroup" {...rowLabels(id)}>
      {options.map((option) => (
        <label className={styles.option} key={option.value} lang={option.lang}>
          <input
            type="radio"
            name={id}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange?.(option.value)}
            disabled={disabled}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
