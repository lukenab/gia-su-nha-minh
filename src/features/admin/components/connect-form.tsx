"use client";

import { Check } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { usePageLocale, usePageT } from "@/features/admin/i18n/client";

import { sendAdminJson } from "./api-client";
import { Dialog } from "./detail-controls";
import styles from "./detail.module.css";

/**
 * Records that the team is reviewing this tutor for this request. Nothing
 * is sent to either person; a dialog asks for an optional first note.
 */
export function ConnectForm({
  requestId,
  tutorId,
  tutorName,
}: {
  requestId: string;
  tutorId: string;
  tutorName: string;
}) {
  const router = useRouter();
  const locale = usePageLocale();
  const { requests, records } = usePageT();
  const t = requests.match;
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const result = await sendAdminJson("/api/admin/connections", "POST", {
      requestId,
      tutorId,
      note,
    });
    if (result.ok && typeof result.data.id === "string") {
      router.push(`/admin/connections/${result.data.id}`);
      router.refresh(); // lists and the request now show the connection
      return; // keep the button locked while navigating
    }
    if (!result.ok) {
      setError(apiErrorText(result, locale));
      if (result.status === 409) router.refresh();
    }
    submitting.current = false;
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        className={`${styles.action} ${styles.actionPrimary}`}
        onClick={() => setOpen(true)}
      >
        {t.propose}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.proposeTitle(tutorName)}
        description={t.proposeText}
      >
        <form className={styles.dialogForm} onSubmit={submit}>
          <label className={styles.dialogField}>
            {t.firstNote}
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              disabled={busy}
              autoFocus
            />
          </label>
          {error && (
            <p role="alert" className={styles.dialogError}>
              {error}
            </p>
          )}
          <div className={styles.dialogActions}>
            <button
              type="button"
              className={styles.action}
              onClick={() => setOpen(false)}
            >
              {records.dialog.cancel}
            </button>
            <button
              type="submit"
              className={`${styles.action} ${styles.actionPrimary}`}
              disabled={busy}
            >
              {busy ? records.dialog.saving : t.proposeSubmit}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

const FILTERS = ["level", "slots", "fee", "all"] as const;

/** Optional criteria as toggle chips; each change applies at once. */
export function MatchFilters() {
  const router = useRouter();
  const t = usePageT().requests.match;
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function toggle(name: string, on: boolean) {
    const next = new URLSearchParams(params.toString());
    if (on) next.set(name, "1");
    else next.delete(name);
    next.delete("page");
    const query = next.toString();
    startTransition(() =>
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }),
    );
  }

  return (
    <fieldset className={styles.chips} data-pending={pending || undefined}>
      <legend className={styles.srOnly}>{t.optional}</legend>
      {FILTERS.map((name) => {
        const on = params.get(name) === "1";
        return (
          <label
            key={name}
            className={`${styles.chip} ${on ? styles.chipOn : ""}`}
          >
            <input
              type="checkbox"
              checked={on}
              onChange={(event) => toggle(name, event.target.checked)}
            />
            {on && <Check size={13} aria-hidden="true" />}
            {t.filters[name]}
          </label>
        );
      })}
    </fieldset>
  );
}
