"use client";

import { Check, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import {
  Confirm,
  Field,
  FormModal,
  modalStyles as modal,
} from "@/features/classes/components/modal";
import room from "@/features/classes/components/room.module.css";

import { sendAdminJson } from "./api-client";
import detail from "./detail.module.css";
import { Toast } from "./toast";
import styles from "./tutor-profile.module.css";

export type ReviewView = {
  check: "identity" | "certificates" | "experience";
  title: string;
  hint: string;
  reviewed: boolean;
  summary: string; // e.g. "Đã xác minh ngày 21/10/2026 bởi Thanh Trà"
  note: string;
};

/** The three review steps; each is recorded in a dialog of its own. */
export function TutorReviewForm({
  endpoint,
  tutor,
  views,
  today,
  editable,
  lockedReason,
}: {
  endpoint: string;
  tutor: string;
  views: ReviewView[];
  today: string;
  editable: boolean;
  lockedReason?: string;
}) {
  const router = useRouter();
  const locale = useAdminLocale();
  const t = useT().tutors.review;
  const [opened, setOpened] = useState<ReviewView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const submitting = useRef(false);

  async function save(view: ReviewView, note: string, date?: string) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(endpoint, "PATCH", {
      check: view.check,
      reviewed: Boolean(date),
      note,
      ...(date ? { reviewedOn: date } : {}),
    });
    submitting.current = false;
    setBusy(false);
    if (!result.ok) {
      setError(apiErrorText(result, locale));
      return;
    }
    setOpened(undefined);
    setToast(date ? t.saved : t.removed);
    router.refresh();
  }

  return (
    <>
      {!editable && lockedReason && (
        <p className={detail.locked}>
          <Lock size={14} aria-hidden="true" />
          {lockedReason}
        </p>
      )}
      <ul className={styles.rows}>
        {views.map((view) => (
          <li key={view.check}>
            <span
              className={`${styles.step} ${view.reviewed ? styles.stepDone : ""}`}
              aria-hidden="true"
            >
              {view.reviewed && <Check size={15} strokeWidth={2.4} />}
            </span>
            <div className={styles.rowCopy}>
              <h3>
                {view.title}
                <span className={detail.srOnly}>
                  {" "}
                  ({view.reviewed ? t.done : t.notDone})
                </span>
              </h3>
              <p>{view.reviewed ? view.summary : view.hint}</p>
              {view.reviewed && view.note && (
                <p className={styles.rowNote}>{view.note}</p>
              )}
            </div>
            {editable && (
              <button
                type="button"
                className={detail.action}
                aria-label={`${view.reviewed ? t.edit : t.record}: ${view.title}`}
                onClick={() => {
                  setError("");
                  setOpened(view);
                }}
              >
                {view.reviewed ? t.edit : t.record}
              </button>
            )}
          </li>
        ))}
      </ul>
      {opened && (
        <ReviewModal
          key={opened.check}
          view={opened}
          tutor={tutor}
          today={today}
          busy={busy}
          error={error}
          onSave={(note, date) => void save(opened, note, date)}
          onClose={() => setOpened(undefined)}
        />
      )}
      {toast && (
        <Toast key={toast} message={toast} onDismiss={() => setToast("")} />
      )}
    </>
  );
}

function ReviewModal({
  view,
  tutor,
  today,
  busy,
  error,
  onSave,
  onClose,
}: {
  view: ReviewView;
  tutor: string;
  today: string;
  busy: boolean;
  error: string;
  /** Without a date the record is removed. */
  onSave: (note: string, date?: string) => void;
  onClose: () => void;
}) {
  const { teaching, tutors, records } = useT();
  const t = tutors.review;
  const [date, setDate] = useState(today);
  const [note, setNote] = useState(view.note);
  const [removing, setRemoving] = useState(false);

  return (
    <FormModal
      title={t.recordTitle(view.title.toLowerCase())}
      description={tutor}
      submitLabel={records.note.save}
      busy={busy}
      error={removing ? undefined : error}
      extra={
        view.reviewed && (
          <button
            type="button"
            className={`${modal.button} ${room.apart}`}
            data-extra
            disabled={busy}
            onClick={() => setRemoving(true)}
          >
            {t.remove}
          </button>
        )
      }
      confirm={
        removing && (
          <Confirm
            title={t.removeTitle}
            text={t.removeText}
            backLabel={teaching.edit.back}
            actionLabel={t.remove}
            busy={busy}
            error={error}
            onBack={() => setRemoving(false)}
            onConfirm={() => onSave(note)}
          />
        )
      }
      onSubmit={() => onSave(note, date)}
      onClose={onClose}
    >
      <p className={modal.notice}>{view.hint}</p>
      <Field label={t.date}>
        <input
          type="date"
          value={date}
          max={today}
          required
          onChange={(event) => setDate(event.target.value)}
        />
      </Field>
      <Field label={t.what}>
        <textarea
          value={note}
          maxLength={500}
          rows={3}
          placeholder={t.placeholder}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </FormModal>
  );
}
