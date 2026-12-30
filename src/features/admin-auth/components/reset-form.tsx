"use client";

import { useId, useState, type FormEvent } from "react";

import { AuthToast } from "@/features/admin-auth/components/auth-toast";
import styles from "@/features/admin-auth/components/auth.module.css";
import { PasswordInput } from "@/features/admin-auth/components/password-input";
import { authErrorText } from "@/features/admin/i18n/auth-errors";
import { useT } from "@/features/admin/i18n/client";

export function ResetPasswordForm({
  token,
  needsName,
}: {
  token: string;
  needsName: boolean;
}) {
  const { auth } = useT();
  const t = auth.reset;
  const id = useId();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  /** API answer or error name; put into words when shown. */
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 10) return setError("tooShort");
    if (password !== confirm) return setError("mismatch");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, name }),
      });
      if (response.ok) {
        window.location.assign("/login?status=password_set");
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
      {needsName && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${id}-name`}>
            {t.name}
          </label>
          <input
            id={`${id}-name`}
            className={styles.input}
            autoComplete="name"
            required
            minLength={2}
            maxLength={60}
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
            aria-describedby={`${id}-name-hint`}
          />
          <p id={`${id}-name-hint`} className={styles.hint}>
            {t.nameHint}
          </p>
        </div>
      )}
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-password`}>
          {t.password}
        </label>
        <PasswordInput
          id={`${id}-password`}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          disabled={busy}
          autoFocus={!needsName}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-confirm`}>
          {t.confirm}
        </label>
        <PasswordInput
          id={`${id}-confirm`}
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          disabled={busy}
          invalid={Boolean(confirm) && confirm !== password}
        />
      </div>
      <button
        type="submit"
        className={`${styles.button} ${styles.primary}`}
        disabled={busy}
      >
        {busy ? t.submitting : t.submit}
      </button>
    </form>
  );
}
