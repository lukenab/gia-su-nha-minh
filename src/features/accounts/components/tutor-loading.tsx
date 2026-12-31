"use client";

import styles from "@/features/admin/components/admin.module.css";
import { useT } from "@/features/admin/i18n/client";

import { useInsideTutorShell } from "./tutor-shell";

/** Shown while a page of the tutor area loads. */
export function TutorLoading() {
  const t = useT().shell;
  if (!useInsideTutorShell()) return null;
  return (
    <div role="status">
      <p className={styles.loadingLabel}>{t.loading}</p>
      {[
        { height: 32, width: "min(260px, 60%)", marginBottom: 12 },
        { height: 18, width: "min(420px, 85%)", marginBottom: 26 },
        { height: 120, marginBottom: 16 },
        { height: 260 },
      ].map((style) => (
        <div key={style.height} className={styles.skeleton} style={style} />
      ))}
    </div>
  );
}
