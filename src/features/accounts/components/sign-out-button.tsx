"use client";

import { useState } from "react";

import { useT } from "@/features/admin/i18n/client";

export function SignOutButton({ className }: { className?: string }) {
  const t = useT().account;
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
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
