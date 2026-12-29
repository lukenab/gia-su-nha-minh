"use client";

import { useState } from "react";

import styles from "@/features/admin-auth/components/auth.module.css";
import { useT } from "@/features/admin/i18n/client";

export function SignOutButton() {
  const t = useT().auth.account;
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={`${styles.button} ${styles.outline}`}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
        window.location.assign("/login?status=signed_out");
      }}
    >
      {t.signOut}
    </button>
  );
}
