"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";

import { AuthAlert } from "@/features/admin-auth/components/auth-alert";
import { AuthToast } from "@/features/admin-auth/components/auth-toast";
import styles from "@/features/admin-auth/components/auth.module.css";
import { authErrorText } from "@/features/admin/i18n/auth-errors";
import { useT } from "@/features/admin/i18n/client";

export function ForgotPasswordForm() {
  const { auth } = useT();
  const t = auth.forgot;
  const id = useId();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  /** API answer or error name; put into words when shown. */
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (response.ok) setSent(true);
      else {
        const data = await response.json().catch(() => ({}));
        setError(String(data.error || "unavailable"));
      }
    } catch {
      setError("network");
    }
    setBusy(false);
  }

  if (sent) {
    return (
      <>
        <AuthAlert tone="ok">{t.sent(email)}</AuthAlert>
        <p className={styles.cardFooter}>
          {t.noEmail}{" "}
          <button
            type="button"
            className={styles.textLink}
            onClick={() => setSent(false)}
          >
            {t.again}
          </button>
          .
        </p>
        <p className={styles.cardFooter}>
          <Link className={styles.textLink} href="/login">
            {auth.backToSignIn}
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        {error && (
          <AuthToast tone="error" title={t.failed} onClose={() => setError("")}>
            {authErrorText(error, auth.errors)}
          </AuthToast>
        )}
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${id}-email`}>
            {auth.email}
          </label>
          <input
            id={`${id}-email`}
            className={styles.input}
            type="email"
            inputMode="email"
            autoComplete="username"
            required
            autoFocus
            placeholder={auth.emailPlaceholder}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
            aria-invalid={error ? true : undefined}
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
      <p className={styles.cardFooter}>
        <Link className={styles.textLink} href="/login">
          {auth.backToSignIn}
        </Link>
      </p>
    </>
  );
}
