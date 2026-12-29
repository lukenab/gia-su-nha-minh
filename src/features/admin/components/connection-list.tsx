"use client";

import type { ComponentType, ReactNode } from "react";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import {
  BudgetIcon,
  CalendarIcon,
  ClockIcon,
  ConnectionsIcon,
  GoalIcon,
  TaskIcon,
  TutorsIcon,
  UserIcon,
  type IconProps,
} from "./icons";
import {
  CONNECTION_VIEW,
  type ConnectionColumn,
  type ListPreferences,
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
export type ConnectionRow = ListRow & {
  tutor: { name: string; code: string };
  goal: { key: string; label: string } | null;
  status: string;
  /** How many of the two sides agreed to start. */
  agreed: number;
  payment: "NOT_DUE" | "UNPAID" | "PAID";
  fee: string;
  updated: { text: string; title: string };
  updatedBy: string;
  recorded: { text: string; title: string };
};

const COLUMN_ICONS: Record<ConnectionColumn, ComponentType<IconProps>> = {
  tutor: TutorsIcon,
  goal: GoalIcon,
  status: TaskIcon,
  agreement: ConnectionsIcon,
  payment: BudgetIcon,
  updated: ClockIcon,
  updatedBy: UserIcon,
  recorded: CalendarIcon,
};

export function ConnectionList(list: {
  rows: ConnectionRow[];
  view: string;
  views: ListView[];
  filters: ListFilter[];
  initialPreferences: ListPreferences<ConnectionColumn>;
  footer: ReactNode;
  empty: ReactNode;
}) {
  const locale = useAdminLocale();
  const t = useT().connections;

  function cell(row: ConnectionRow, column: ConnectionColumn) {
    switch (column) {
      case "tutor":
        return (
          <span className={styles.second}>
            {row.tutor.name}
            <small>{row.tutor.code}</small>
          </span>
        );
      case "goal":
        return row.goal ? (
          <span className={styles.tag} data-goal={row.goal.key}>
            {row.goal.label}
          </span>
        ) : (
          dash
        );
      case "status":
        return (
          <StatusBadge kind="connection" status={row.status} locale={locale} />
        );
      case "agreement":
        return t.agreed(row.agreed);
      case "payment":
        return row.payment === "NOT_DUE" ? (
          <span className={styles.muted}>{t.payment.NOT_DUE}</span>
        ) : (
          <span
            className={styles.tag}
            data-tone={row.payment === "PAID" ? "good" : "warn"}
          >
            {t.payment[row.payment]} {row.fee}
          </span>
        );
      case "updated":
      case "recorded":
        return <span title={row[column].title}>{row[column].text}</span>;
      default:
        return row[column] || dash;
    }
  }

  return (
    <RecordList
      {...list}
      kind="connections"
      nameLabel={t.columns.learner}
      columns={CONNECTION_VIEW.columns.map((key) => ({
        key,
        label: t.columns[key],
        icon: COLUMN_ICONS[key],
      }))}
      cell={cell}
      cookie={CONNECTION_VIEW.cookie}
      selectAllLabel={t.selectAll}
    />
  );
}
