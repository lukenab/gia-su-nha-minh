"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";

import { AuthToast } from "@/features/admin-auth/components/auth-toast";
import styles from "@/features/admin-auth/components/auth.module.css";
import { PasswordInput } from "@/features/admin-auth/components/password-input";
import { authErrorText } from "@/features/admin/i18n/auth-errors";
import { useT } from "@/features/admin/i18n/client";

export function PasswordLoginForm({ next = "/admin" }: { next?: string }) {
  const { auth } = useT();
  const t = auth.login;
  const id = useId();
  const [email, setEmail] = useState("");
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
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        // Learners and tutors have their own page; `next` is an admin page.
        const data = await response.json().catch(() => ({}));
        window.location.assign(data.next === "/account" ? "/account" : next);
        return;
      }
      const data = await response.json().catch(() => ({}));
      setError(String(data.error || "unavailable"));
    } catch {
      setError("network");
    }
    setPassword("");
    setBusy(false);
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate={false}>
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
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          value={email}
          placeholder={auth.emailPlaceholder}
          onChange={(event) => setEmail(event.target.value)}
          disabled={busy}
          aria-invalid={error ? true : undefined}
        />
      </div>
      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor={`${id}-password`}>
            {t.password}
          </label>
          <Link className={styles.textLink} href="/forgot-password">
            {t.forgot}
          </Link>
        </div>
        <PasswordInput
          id={`${id}-password`}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder={t.passwordPlaceholder}
          disabled={busy}
          invalid={Boolean(error)}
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
