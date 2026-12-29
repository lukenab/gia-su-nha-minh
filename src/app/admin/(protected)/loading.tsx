"use client";

import styles from "@/features/admin/components/admin.module.css";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

export default function AdminLoading() {
  const t = useT().shell;
  return (
    <div role="status" lang={useAdminLocale()}>
      <p className={styles.loadingLabel}>{t.loading}</p>
      <div
        className={styles.skeleton}
        style={{ height: 36, width: "min(360px, 60%)", marginBottom: 14 }}
      />
      <div
        className={styles.skeleton}
        style={{ height: 18, width: "min(620px, 85%)", marginBottom: 28 }}
      />
      <div className={styles.statGrid}>
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className={styles.skeleton} style={{ height: 112 }} />
        ))}
      </div>
      <div className={styles.skeleton} style={{ height: 280 }} />
    </div>
  );
}
