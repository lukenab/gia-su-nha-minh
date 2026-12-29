"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import {
  DEFAULT_ADMIN_SETTINGS,
  MAX_FEE_AMOUNT,
  PUBLIC_RESPONSE_HOURS,
  RESPONSE_HOURS,
  type AdminSettingsView,
} from "@/features/admin/settings";
import { parseFeeInput } from "@/features/admin/settings-page";
import { formatDateTime } from "@/shared/lib/format";

import admin from "./admin.module.css";
import { sendAdminJson, type ApiResult } from "./api-client";
import {
  rowLabels,
  Segmented,
  SettingRow,
  SettingsCard,
} from "./settings-parts";
import styles from "./settings.module.css";
import { Toast } from "./toast";
import { refreshAdminSummary } from "./use-admin-summary";

const URL = "/api/admin/settings";

/**
 * Team settings. Nothing changes until it is saved. `saved` is what the
 * server last confirmed; the form keeps what was typed after any error.
 */
export function WorkflowForm({ initial }: { initial: AdminSettingsView }) {
  const router = useRouter();
  const locale = useAdminLocale();
  const { workflow: t, errors } = useT().settings;
  const number = (value: number) =>
    value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");

  const [saved, setSaved] = useState(initial);
  const [hours, setHours] = useState(initial.responseHours);
  const [feeText, setFeeText] = useState(() => number(initial.feeAmount));
  const [busy, setBusy] = useState<"save" | "load" | null>(null);
  const [feeError, setFeeError] = useState("");
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [toast, setToast] = useState("");
  const working = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const feeRef = useRef<HTMLInputElement>(null);

  const fee = parseFeeInput(feeText);
  const hoursChanged = hours !== saved.responseHours;
  const feeChanged = !fee.ok || fee.amount !== saved.feeAmount;
  const changed = hoursChanged || feeChanged;

  function show(values: AdminSettingsView) {
    setHours(values.responseHours);
    setFeeText(number(values.feeAmount));
    setFeeError("");
    setError("");
    setStale(false);
    // The button just used is disabled or gone; stay at the form.
    formRef.current?.focus({ preventScroll: true });
  }

  function fail(result: Extract<ApiResult, { ok: false }>) {
    setError(
      result.status === 0
        ? errors.network
        : result.status === 401
          ? errors.session
          : result.status >= 500
            ? errors.unavailable
            : errors.invalid,
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current || !changed) return;
    if (!fee.ok) {
      setFeeError(
        fee.reason === "empty"
          ? t.fee.empty
          : t.fee.invalid(number(MAX_FEE_AMOUNT)),
      );
      feeRef.current?.focus();
      return;
    }
    working.current = true;
    setBusy("save");
    setError("");
    setStale(false);
    setToast("");
    const result = await sendAdminJson(URL, "PATCH", {
      responseHours: hours,
      feeAmount: fee.amount,
      revision: saved.revision,
    });
    working.current = false;
    setBusy(null);
    if (result.ok) {
      // Anything typed while saving stays in the form as a new change.
      setSaved(result.data as unknown as AdminSettingsView);
      setToast(t.saved);
      refreshAdminSummary();
      router.refresh();
      formRef.current?.focus({ preventScroll: true });
    } else if (result.status === 409) setStale(true);
    else fail(result);
  }

  async function loadLatest() {
    if (working.current) return;
    working.current = true;
    setBusy("load");
    setError("");
    const result = await sendAdminJson(URL, "GET");
    working.current = false;
    setBusy(null);
    if (!result.ok) return fail(result);
    const latest = result.data as unknown as AdminSettingsView;
    setSaved(latest);
    show(latest);
    setToast(t.latestLoaded);
    refreshAdminSummary();
    router.refresh();
  }

  return (
    <>
      <SettingsCard title={t.rules}>
        <form
          ref={formRef}
          className={styles.form}
          tabIndex={-1}
          aria-labelledby="settings-group"
          noValidate
          onSubmit={submit}
        >
          <SettingRow
            id="deadline"
            title={t.deadline.title}
            hint={t.deadline.hint(PUBLIC_RESPONSE_HOURS)}
            more={
              <div className={styles.rowMore} role="status">
                {hoursChanged && hours !== PUBLIC_RESPONSE_HOURS && (
                  <p className={styles.warning}>{t.deadline.warning}</p>
                )}
              </div>
            }
          >
            <Segmented
              id="deadline"
              value={hours}
              options={RESPONSE_HOURS.map((value) => ({
                value,
                label: t.deadline.hours(value),
              }))}
              onChange={setHours}
            />
          </SettingRow>
          <SettingRow
            id="fee"
            title={t.fee.title}
            hint={t.fee.hint}
            more={
              <>
                <div className={styles.rowMore} role="status">
                  {feeChanged &&
                    fee.ok &&
                    fee.amount !== DEFAULT_ADMIN_SETTINGS.feeAmount && (
                      <p className={styles.warning}>
                        {t.fee.warning(
                          number(DEFAULT_ADMIN_SETTINGS.feeAmount),
                        )}
                      </p>
                    )}
                </div>
                {feeError && (
                  <div className={styles.rowMore}>
                    <p className={styles.error} id="fee-error" role="alert">
                      {feeError}
                    </p>
                  </div>
                )}
              </>
            }
          >
            <label className={`${styles.inputBox} ${styles.feeBox}`}>
              <input
                ref={feeRef}
                inputMode="numeric"
                autoComplete="off"
                value={feeText}
                {...rowLabels("fee")}
                aria-describedby={feeError ? "fee-hint fee-error" : "fee-hint"}
                aria-invalid={Boolean(feeError)}
                onChange={(event) => {
                  setFeeText(event.target.value);
                  setFeeError("");
                }}
                onBlur={() =>
                  // From the latest text: showing other values also blurs it.
                  setFeeText((text) => {
                    const typed = parseFeeInput(text);
                    return typed.ok ? number(typed.amount) : text;
                  })
                }
              />
              VND
            </label>
          </SettingRow>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {stale && (
            <div className={`${styles.error} ${styles.stale}`} role="alert">
              <span>{t.stale}</span>
              <button
                type="button"
                className={`${admin.button} ${admin.buttonQuiet}`}
                aria-disabled={busy !== null}
                onClick={loadLatest}
              >
                {busy === "load" ? t.loadingLatest : t.loadLatest}
              </button>
            </div>
          )}
          <div className={styles.saveBar}>
            <p>
              {saved.updatedBy
                ? t.changedBy(saved.updatedBy, formatDateTime(saved.updatedAt))
                : t.neverChanged}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={`${admin.button} ${admin.buttonQuiet}`}
                disabled={!changed}
                aria-disabled={busy !== null}
                onClick={() => {
                  if (!working.current) show(saved);
                }}
              >
                {t.discard}
              </button>
              <button
                type="submit"
                className={`${admin.button} ${admin.buttonPrimary}`}
                disabled={!changed}
                aria-disabled={busy !== null}
              >
                {busy === "save" ? t.saving : t.save}
              </button>
            </div>
          </div>
        </form>
      </SettingsCard>
      <SettingsCard title={t.matching}>
        <SettingRow
          id="tutor-count"
          title={t.tutors.title}
          hint={t.tutors.hint}
          pending
        >
          <Segmented
            id="tutor-count"
            value={3}
            options={[1, 2, 3].map((value) => ({
              value,
              label: String(value),
            }))}
            disabled
          />
        </SettingRow>
      </SettingsCard>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
