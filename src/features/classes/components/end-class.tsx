"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import admin from "@/features/admin/components/admin.module.css";
import { sendAdminJson } from "@/features/admin/components/api-client";
import { Toast } from "@/features/admin/components/toast";
import { refreshAdminSummary } from "@/features/admin/components/use-admin-summary";
import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import { Field, FormModal, modalStyles as modal } from "./modal";

/** Stays on the page after the class ended, so its toast can be read. */
export function EndClass({
  id,
  revision,
  open,
  learner,
  tutor,
  left,
}: {
  id: string;
  revision: number;
  open: boolean;
  learner: string;
  tutor: string;
  /** Lessons that have not taken place. */
  left: number;
}) {
  const t = useT().classes.end;
  const locale = useAdminLocale();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function end() {
    setBusy(true);
    setError("");
    const result = await sendAdminJson(`/api/admin/classes/${id}/end`, "POST", {
      revision,
      reason,
    });
    setBusy(false);
    if (result.ok) {
      setAsking(false);
      setToast(t.ended);
      refreshAdminSummary();
    } else setError(apiErrorText(result, locale));
    if (result.ok || result.status === 409) router.refresh();
  }

  return (
    <>
      {open && (
        <button
          type="button"
          className={`${admin.button} ${admin.buttonDanger}`}
          onClick={() => {
            setReason("");
            setError("");
            setAsking(true);
          }}
        >
          {t.action}
        </button>
      )}
      {asking && (
        <FormModal
          title={t.title}
          description={t.text(learner, tutor)}
          submitLabel={t.action}
          danger
          busy={busy}
          error={error}
          onSubmit={end}
          onClose={() => setAsking(false)}
        >
          {left > 0 && (
            <p className={`${modal.notice} ${modal.warning}`}>{t.left(left)}</p>
          )}
          <Field label={t.reason}>
            <input
              type="text"
              required
              maxLength={120}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
        </FormModal>
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
