"use client";

import styles from "@/features/admin/components/admin.module.css";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

export default function AdminError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const t = useT().shell.error;
  return (
    <div className={styles.card} role="alert" lang={useAdminLocale()}>
      <div className={styles.empty}>
        <h2>{t.title}</h2>
        <p>{t.body}</p>
        <div className={styles.emptyActions}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={reset}
          >
            {t.retry}
          </button>
        </div>
      </div>
    </div>
  );
}
