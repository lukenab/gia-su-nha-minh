"use client";

import { CircleCheck, Circle, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import { sendAdminJson } from "./api-client";
import styles from "./detail.module.css";

export type ReviewView = {
  check: "identity" | "certificates" | "experience";
  title: string;
  hint: string;
  reviewed: boolean;
  summary: string; // e.g. "Đã xác minh ngày 21/10/2026 bởi Thanh Trà"
  note: string;
};

function ReviewRow({
  endpoint,
  view,
  today,
  editable,
}: {
  endpoint: string;
  view: ReviewView;
  today: string;
  editable: boolean;
}) {
  const router = useRouter();
  const locale = useAdminLocale();
  const { records, tutors } = useT();
  const t = tutors.review;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState(view.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function save(reviewed: boolean, event?: FormEvent) {
    event?.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(endpoint, "PATCH", {
      check: view.check,
      reviewed,
      note,
      ...(reviewed ? { reviewedOn: date } : {}),
    });
    if (result.ok) {
      setOpen(false);
      router.refresh();
    } else {
      setError(apiErrorText(result, locale));
    }
    submitting.current = false;
    setBusy(false);
  }

  return (
    <li className={`${styles.check} ${view.reviewed ? styles.checkDone : ""}`}>
      <div className={styles.checkHead}>
        {view.reviewed ? (
          <CircleCheck size={18} aria-hidden="true" />
        ) : (
          <Circle size={18} aria-hidden="true" />
        )}
        <div className={styles.checkCopy}>
          <h3>
            {view.title}
            <span className={styles.srOnly}>
              {" "}
              ({view.reviewed ? t.done : t.notDone})
            </span>
          </h3>
          <p className={styles.muted}>
            {view.reviewed ? view.summary : view.hint}
          </p>
          {view.reviewed && view.note && (
            <p className={styles.checkNote}>{view.note}</p>
          )}
        </div>
        {editable && !open && (
          <button
            type="button"
            className={styles.actionLink}
            onClick={() => setOpen(true)}
            aria-expanded={open}
          >
            {view.reviewed ? t.edit : t.record}
          </button>
        )}
      </div>
      {editable && open && (
        <form className={styles.checkForm} onSubmit={(e) => save(true, e)}>
          <label className={styles.dialogField} htmlFor={`${id}-date`}>
            {t.date}
            <input
              id={`${id}-date`}
              type="date"
              value={date}
              max={today}
              required
              onChange={(event) => setDate(event.target.value)}
              disabled={busy}
            />
          </label>
          <label className={styles.dialogField} htmlFor={`${id}-note`}>
            {t.what}
            <textarea
              id={`${id}-note`}
              value={note}
              maxLength={500}
              rows={3}
              onChange={(event) => setNote(event.target.value)}
              disabled={busy}
              placeholder={t.placeholder}
            />
          </label>
          {error && (
            <p role="alert" className={styles.dialogError}>
              {error}
            </p>
          )}
          <div className={styles.checkActions}>
            {view.reviewed && (
              <button
                type="button"
                className={`${styles.actionLink} ${styles.actionLinkDanger}`}
                disabled={busy}
                onClick={() => save(false)}
              >
                {t.remove}
              </button>
            )}
            <button
              type="button"
              className={styles.action}
              onClick={() => setOpen(false)}
              disabled={busy}
            >
              {records.dialog.cancel}
            </button>
            <button
              type="submit"
              className={`${styles.action} ${styles.actionPrimary}`}
              disabled={busy}
            >
              {busy ? records.note.saving : records.note.save}
            </button>
          </div>
        </form>
      )}
    </li>
  );
}

/** The three review steps as a checklist with progress. */
export function TutorReviewForm({
  endpoint,
  views,
  today,
  editable,
  lockedReason,
}: {
  endpoint: string;
  views: ReviewView[];
  today: string;
  editable: boolean;
  lockedReason?: string;
}) {
  const t = useT().tutors.review;
  const done = views.filter((view) => view.reviewed).length;
  return (
    <>
      <div className={styles.progress}>
        <span>
          <strong>
            {done}/{views.length}
          </strong>{" "}
          {t.verified}
        </span>
        <span
          className={styles.progressTrack}
          role="progressbar"
          aria-label={t.progress}
          aria-valuemin={0}
          aria-valuemax={views.length}
          aria-valuenow={done}
        >
          <span style={{ width: `${(done / views.length) * 100}%` }} />
        </span>
      </div>
      {!editable && lockedReason && (
        <p className={styles.locked}>
          <Lock size={14} aria-hidden="true" />
          {lockedReason}
        </p>
      )}
      <ul className={styles.checklist}>
        {views.map((view) => (
          <ReviewRow
            key={`${view.check}-${view.reviewed}-${view.summary}`}
            endpoint={endpoint}
            view={view}
            today={today}
            editable={editable}
          />
        ))}
      </ul>
    </>
  );
}
