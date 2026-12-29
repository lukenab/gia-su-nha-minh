"use client";

import type { ComponentType, ReactNode } from "react";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import {
  BudgetIcon,
  CalendarIcon,
  ClockIcon,
  GoalIcon,
  LevelIcon,
  TaskIcon,
  UserIcon,
  ViewIcon,
  type IconProps,
} from "./icons";
import {
  TUTOR_VIEW,
  type ListPreferences,
  type TutorColumn,
} from "./list-preferences";
import {
  RecordList,
  dash,
  type ListFilter,
  type ListRow,
  type ListView,
} from "./record-list";
import styles from "./record-list.module.css";
import { StatusBadge } from "./ui";

/** Plain values only: nothing of the stored record reaches the browser. */
export type TutorRow = ListRow & {
  areas: { key: string; label: string }[];
  status: string;
  /** Review steps recorded so far. */
  reviewed: number;
  /** Null when never confirmed with the tutor. */
  accepting: boolean | null;
  fee: string;
  format: string;
  experience: string;
  slots: string;
  submitted: { text: string; title: string };
};

const COLUMN_ICONS: Record<TutorColumn, ComponentType<IconProps>> = {
  areas: GoalIcon,
  status: TaskIcon,
  accepting: UserIcon,
  fee: BudgetIcon,
  format: ViewIcon,
  experience: LevelIcon,
  slots: CalendarIcon,
  submitted: ClockIcon,
};
/** More areas than this are counted, with their names in the tooltip. */
const MAX_AREAS = 2;

export function TutorList(list: {
  rows: TutorRow[];
  view: string;
  views: ListView[];
  filters: ListFilter[];
  initialPreferences: ListPreferences<TutorColumn>;
  footer: ReactNode;
  empty: ReactNode;
}) {
  const locale = useAdminLocale();
  const t = useT().tutors;

  function cell(row: TutorRow, column: TutorColumn) {
    switch (column) {
      case "areas": {
        const more = row.areas.slice(MAX_AREAS);
        return (
          <span className={styles.tags}>
            {row.areas.slice(0, MAX_AREAS).map((area) => (
              <span key={area.key} className={styles.tag} data-goal={area.key}>
                {area.label}
              </span>
            ))}
            {more.length > 0 && (
              <span
                className={styles.tag}
                title={more.map((area) => area.label).join(", ")}
              >
                +{more.length}
              </span>
            )}
          </span>
        );
      }
      case "status":
        return (
          <>
            <StatusBadge kind="tutor" status={row.status} locale={locale} />
            {row.status === "REVIEWING" && (
              <span className={styles.hint}>{t.steps(row.reviewed)}</span>
            )}
          </>
        );
      case "accepting":
        return row.accepting ? (
          <span className={styles.tag} data-tone="good">
            {t.accepting.yes}
          </span>
        ) : (
          <span className={styles.muted}>
            {row.accepting === null ? t.accepting.unknown : t.accepting.no}
          </span>
        );
      case "submitted":
        return <span title={row.submitted.title}>{row.submitted.text}</span>;
      default:
        return row[column] || dash;
    }
  }

  return (
    <RecordList
      {...list}
      kind="tutors"
      nameLabel={t.columns.tutor}
      columns={TUTOR_VIEW.columns.map((key) => ({
        key,
        label: t.columns[key],
        icon: COLUMN_ICONS[key],
      }))}
      cell={cell}
      cookie={TUTOR_VIEW.cookie}
      selectAllLabel={t.selectAll}
    />
  );
}
