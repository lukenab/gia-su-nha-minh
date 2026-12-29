"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { useT } from "@/features/admin/i18n/client";
import { accountErrorKey, lockedMinutes } from "@/features/admin/settings-page";

import admin from "./admin.module.css";
import { sendAdminJson, type ApiResult } from "./api-client";
import { rowLabels, SettingRow } from "./settings-parts";
import styles from "./settings.module.css";
import { Toast } from "./toast";

/** The account API answers in English; shows the same error translated. */
function useAccountError() {
  const t = useT().settings.errors;
  return (
    form: "name" | "password",
    result: Extract<ApiResult, { ok: false }>,
  ) => {
    const key = accountErrorKey(form, result);
    return key === "locked"
      ? t.locked(lockedMinutes(result.error) ?? 15)
      : t[key];
  };
}

export function DisplayNameForm({ initial }: { initial: string }) {
  const router = useRouter();
  const { account, errors } = useT().settings;
  const t = account.name;
  const errorText = useAccountError();
  const [saved, setSaved] = useState(initial);
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const working = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const changed = name.trim() !== saved;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current || !changed) return;
    if (name.trim().length < 2) {
      setError(errors.name);
      inputRef.current?.focus();
      return;
    }
    working.current = true;
    setBusy(true);
    setError("");
    setToast("");
    const result = await sendAdminJson("/api/admin/account/profile", "PATCH", {
      name,
    });
    working.current = false;
    setBusy(false);
    // The button is disabled after saving; the field is next to it.
    inputRef.current?.focus();
    if (!result.ok) return setError(errorText("name", result));
    const stored = String(result.data.name);
    setSaved(stored);
    setName(stored);
    setToast(t.saved);
    router.refresh();
  }

  return (
    <SettingRow
      id="name"
      title={t.title}
      hint={t.hint}
      more={
        error && (
          <div className={styles.rowMore}>
            <p className={styles.error} id="name-error" role="alert">
              {error}
            </p>
          </div>
        )
      }
    >
      <form className={styles.nameForm} onSubmit={submit} noValidate>
        <div className={styles.inputBox}>
          <input
            ref={inputRef}
            value={name}
            maxLength={60}
            autoComplete="name"
            readOnly={busy}
            {...rowLabels("name")}
            aria-describedby={error ? "name-hint name-error" : "name-hint"}
            aria-invalid={Boolean(error)}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
        </div>
        <button
          type="submit"
          className={`${admin.button} ${admin.buttonPrimary}`}
          disabled={!changed}
          aria-disabled={busy}
        >
          {t.save}
        </button>
      </form>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </SettingRow>
  );
}

type PasswordFields = { current: string; next: string; confirm: string };
const EMPTY: PasswordFields = { current: "", next: "", confirm: "" };

/** `changedAt` is already formatted; null when never recorded. */
export function PasswordForm({
  email,
  changedAt,
}: {
  email: string;
  changedAt: string | null;
}) {
  const router = useRouter();
  const { account, errors } = useT().settings;
  const t = account.password;
  const errorText = useAccountError();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{
    field?: keyof PasswordFields;
    text: string;
  } | null>(null);
  const [toast, setToast] = useState("");
  const working = useRef(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (open)
      formRef.current
        ?.querySelector<HTMLInputElement>('[name="current"]')
        ?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    setValues(EMPTY);
    setError(null);
    openRef.current?.focus();
  }

  function fail(text: string, field?: keyof PasswordFields) {
    setError({ text, field });
    if (field)
      formRef.current
        ?.querySelector<HTMLInputElement>(`[name="${field}"]`)
        ?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current) return;
    if (!values.current) return fail(t.currentMissing, "current");
    if (values.next.length < 10) return fail(errors.tooShort, "next");
    if (values.next !== values.confirm) return fail(t.mismatch, "confirm");
    working.current = true;
    setBusy(true);
    setError(null);
    setToast("");
    const result = await sendAdminJson("/api/admin/account/password", "POST", {
      current: values.current,
      next: values.next,
    });
    working.current = false;
    setBusy(false);
    if (result.ok) {
      close();
      setToast(t.saved);
      router.refresh();
      return;
    }
    fail(
      errorText("password", result),
      result.status === 422
        ? "next"
        : accountErrorKey("password", result) === "wrongPassword"
          ? "current"
          : undefined,
    );
  }

  const field = (name: keyof PasswordFields, label: string, hint?: string) => {
    const described = [
      hint && `password-${name}-hint`,
      error?.field === name && "password-error",
    ].filter(Boolean);
    return (
      <div className={admin.field}>
        <label htmlFor={`password-${name}`}>{label}</label>
        <div className={styles.inputBox}>
          <input
            id={`password-${name}`}
            name={name}
            type="password"
            autoComplete={
              name === "current" ? "current-password" : "new-password"
            }
            required
            readOnly={busy}
            value={values[name]}
            aria-invalid={error?.field === name}
            aria-describedby={described.join(" ") || undefined}
            onChange={(event) => {
              setValues({ ...values, [name]: event.target.value });
              setError(null);
            }}
          />
        </div>
        {hint && <small id={`password-${name}-hint`}>{hint}</small>}
      </div>
    );
  };

  return (
    <SettingRow
      id="password"
      title={t.title}
      hint={
        <>
          {changedAt && `${t.changedAt(changedAt)} `}
          {t.sessions}
        </>
      }
      more={
        open && (
          <form
            ref={formRef}
            id="password-form"
            className={`${styles.rowMore} ${styles.passwordForm}`}
            aria-labelledby="password-title"
            noValidate
            onSubmit={submit}
          >
            {/* Lets password managers save the new password for this account. */}
            <input
              type="email"
              name="username"
              autoComplete="username"
              value={email}
              readOnly
              hidden
            />
            {field("current", t.current)}
            {field("next", t.next, t.nextHint)}
            {field("confirm", t.confirm)}
            {error && (
              <p className={styles.error} id="password-error" role="alert">
                {error.text}
              </p>
            )}
            <div className={styles.actions}>
              <button
                type="submit"
                className={`${admin.button} ${admin.buttonPrimary}`}
                aria-disabled={busy}
              >
                {t.submit}
              </button>
              <button
                type="button"
                className={`${admin.button} ${admin.buttonQuiet}`}
                aria-disabled={busy}
                onClick={() => {
                  if (!working.current) close();
                }}
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )
      }
    >
      <button
        ref={openRef}
        type="button"
        className={`${admin.button} ${admin.buttonQuiet}`}
        aria-expanded={open}
        aria-controls={open ? "password-form" : undefined}
        onClick={() => {
          if (working.current) return;
          if (open) close();
          else setOpen(true);
        }}
      >
        {t.open}
      </button>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </SettingRow>
  );
}
