"use client";

import { useId, useState, type FormEvent } from "react";

import { AuthToast } from "@/features/admin-auth/components/auth-toast";
import styles from "@/features/admin-auth/components/auth.module.css";
import { PasswordInput } from "@/features/admin-auth/components/password-input";
import { authErrorText } from "@/features/admin/i18n/auth-errors";
import { useT } from "@/features/admin/i18n/client";

export function ActivateForm({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const { auth } = useT();
  const t = auth.activate;
  const id = useId();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  /** API answer or error name; put into words when shown. */
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (response.ok) {
        window.location.assign("/account");
        return;
      }
      const data = await response.json().catch(() => ({}));
      setError(String(data.error || "unavailable"));
    } catch {
      setError("network");
    }
    setBusy(false);
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {error && (
        <AuthToast tone="error" title={t.failed} onClose={() => setError("")}>
          {authErrorText(error, auth.errors)}
        </AuthToast>
      )}
      {/* Lets the browser save the password for the right account. */}
      <input
        type="email"
        name="email"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor={`${id}-password`}>
            {t.password}
          </label>
          <span className={styles.hint}>{t.passwordHint}</span>
        </div>
        <PasswordInput
          id={`${id}-password`}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          disabled={busy}
          invalid={Boolean(error)}
          autoFocus
        />
      </div>
      <button
        type="submit"
        className={`${styles.button} ${styles.primary}`}
        disabled={busy}
      >
        {busy ? t.submitting : t.title}
      </button>
    </form>
  );
}
