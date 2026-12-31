"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import admin from "@/features/admin/components/admin.module.css";
import { sendAdminJson } from "@/features/admin/components/api-client";
import settings from "@/features/admin/components/settings.module.css";
import { Toast } from "@/features/admin/components/toast";
import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { formatDate } from "@/shared/lib/format";

import type { Holiday } from "../timetable";

import { addDays } from "../timetable";
import { MAX_HOLIDAY_DAYS, earliestStart } from "../validation";
import styles from "./classes.module.css";
import { Field, FormModal, modalStyles as modal } from "./modal";

export function HolidaysPanel({
  holidays,
}: {
  holidays: (Holiday & { id: string; lessons: number })[];
}) {
  const t = useT().classes.holidays;
  const locale = useAdminLocale();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const addRef = useRef<HTMLButtonElement>(null);

  async function remove(id: string) {
    setRemoving(id);
    setError("");
    const result = await sendAdminJson(
      `/api/admin/holidays/${id}`,
      "DELETE",
      {},
    );
    setRemoving("");
    if (result.ok) setToast(t.removed);
    else setError(apiErrorText(result, locale));
    if (result.ok || result.status === 404) {
      // The pressed button goes away with its row.
      addRef.current?.focus();
      router.refresh();
    }
  }

  return (
    <>
      <section className={settings.card}>
        <div className={styles.holidayHead}>
          <h3>{t.list}</h3>
          <button
            ref={addRef}
            type="button"
            className={`${admin.button} ${admin.buttonQuiet}`}
            onClick={() => setAdding(true)}
          >
            {t.add}
          </button>
        </div>
        {error && (
          <p className={settings.error} role="alert">
            {error}
          </p>
        )}
        {holidays.length ? (
          <ul className={styles.holidays}>
            {holidays.map((holiday) => (
              <li key={holiday.id}>
                <div>
                  <strong>{holiday.name}</strong>
                  <span>
                    {t.range(formatDate(holiday.from), formatDate(holiday.to))}
                  </span>
                </div>
                {holiday.lessons > 0 && (
                  <span className={`${styles.tag} ${styles.attention}`}>
                    {t.lessons(holiday.lessons)}
                  </span>
                )}
                <button
                  type="button"
                  className={`${admin.button} ${admin.buttonQuiet}`}
                  aria-label={t.removeName(holiday.name)}
                  disabled={removing !== ""}
                  onClick={() => remove(holiday.id)}
                >
                  {t.remove}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.nothing}>
            <strong>{t.empty}</strong>
            <p>{t.emptyHelp}</p>
          </div>
        )}
      </section>
      {adding && (
        <HolidayForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            setToast(t.added);
            router.refresh();
          }}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}

function HolidayForm({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT().classes.holidays;
  const locale = useAdminLocale();
  const [name, setName] = useState("");
  const [from, setFrom] = useState(earliestStart);
  const [to, setTo] = useState(earliestStart);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toRef = useRef<HTMLInputElement>(null);

  async function save() {
    const problem =
      to < from
        ? t.wrongOrder
        : to > addDays(from, MAX_HOLIDAY_DAYS - 1)
          ? t.tooLong(MAX_HOLIDAY_DAYS)
          : "";
    if (problem) {
      toRef.current?.setCustomValidity(problem);
      toRef.current?.reportValidity();
      return;
    }
    setBusy(true);
    setError("");
    const result = await sendAdminJson("/api/admin/holidays", "POST", {
      name,
      from,
      to,
    });
    if (result.ok) {
      onSaved();
      return;
    }
    setBusy(false);
    setError(apiErrorText(result, locale));
  }

  return (
    <FormModal
      title={t.add}
      submitLabel={t.add}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <Field label={t.name}>
        <input
          type="text"
          required
          maxLength={60}
          placeholder={t.example}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <div className={modal.two}>
        <Field label={t.from}>
          <input
            type="date"
            required
            value={from}
            onChange={(event) => {
              toRef.current?.setCustomValidity("");
              setFrom(event.target.value);
              // Most holidays start by moving both dates.
              if (to < event.target.value) setTo(event.target.value);
            }}
          />
        </Field>
        <Field label={t.to}>
          <input
            ref={toRef}
            type="date"
            required
            value={to}
            onChange={(event) => {
              event.target.setCustomValidity("");
              setTo(event.target.value);
            }}
          />
        </Field>
      </div>
    </FormModal>
  );
}
