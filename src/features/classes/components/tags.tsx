import type { AdminMessages } from "@/features/admin/i18n/messages";

import type { ClassWarning, LessonStatus } from "../progress";

import { warningText } from "../text";
import styles from "./classes.module.css";

type Messages = AdminMessages["classes"];

/** What needs attention in a class, or simply that it is running. */
export function WarningTags({
  item,
  t,
}: {
  item: { open: boolean; warnings: ClassWarning[] };
  t: Messages;
}) {
  if (!item.warnings.length)
    return (
      <span className={`${styles.tag} ${item.open ? styles.good : ""}`}>
        {item.open ? t.state.open : t.state.ended}
      </span>
    );
  return (
    <span className={styles.tags}>
      {item.warnings.map((warning) => (
        <span
          key={warning.kind}
          className={`${styles.tag} ${warning.kind === "absentTwice" ? styles.bad : styles.attention}`}
        >
          {warningText(warning, t)}
        </span>
      ))}
    </span>
  );
}

const TONES: Record<LessonStatus, string | undefined> = {
  "": styles.attention,
  present: styles.good,
  late: styles.attention,
  excused: styles.info,
  absent: styles.bad,
  cancelled: undefined,
};

/** Attendance of one past lesson. */
export function LessonTag({
  status,
  t,
}: {
  status: LessonStatus;
  t: Messages;
}) {
  return (
    <span className={`${styles.tag} ${TONES[status] ?? ""}`}>
      {t.detail.status[status || "unmarked"]}
    </span>
  );
}
