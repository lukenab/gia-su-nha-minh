"use client";
/*
 * Agreement and fee for a connection: a summary with one action each, and
 * the form in a dialog. Writes go to the existing operation APIs, which
 * check the revision so a stale page cannot record twice. Do not give the
 * panels a `key` made from the revision: the refresh after saving would drop
 * the message.
 */
import { CircleCheck, Circle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { usePageLocale, usePageT } from "@/features/admin/i18n/client";
import { moneyText } from "@/features/admin/i18n/format";
import { formatDateTime } from "@/shared/lib/format";

import { sendAdminJson } from "./api-client";
import { Dialog } from "./detail-controls";
import styles from "./detail.module.css";
import { Toast } from "./toast";

function OperationForm({
  endpoint,
  body,
  children,
  label,
  danger,
  onDone,
}: {
  endpoint: string;
  body: () => unknown;
  children: ReactNode;
  label: string;
  danger?: boolean;
  onDone: (message: string) => void;
}) {
  const router = useRouter();
  const locale = usePageLocale();
  const { connections: t, records } = usePageT();
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(endpoint, "PATCH", body());
    setBusy(false);
    locked.current = false;
    if (result.ok) {
      onDone(t.saved);
      router.refresh();
    } else {
      setError(apiErrorText(result, locale));
      if (result.status === 409) router.refresh();
    }
  }
  return (
    <form onSubmit={submit} className={styles.dialogForm}>
      <fieldset disabled={busy} className={styles.dialogFieldset}>
        {children}
      </fieldset>
      {error && (
        <p role="alert" className={styles.dialogError}>
          {error}
        </p>
      )}
      <div className={styles.dialogActions}>
        <button
          type="submit"
          className={`${styles.action} ${danger ? styles.actionDanger : styles.actionPrimary}`}
          disabled={busy}
        >
          {busy ? records.dialog.saving : label}
        </button>
      </div>
    </form>
  );
}

function Party({ label, at }: { label: string; at: string | null }) {
  const t = usePageT().connections.agreement;
  return (
    <li className={at ? styles.partyDone : undefined}>
      {at ? (
        <CircleCheck size={16} aria-hidden="true" />
      ) : (
        <Circle size={16} aria-hidden="true" />
      )}
      <span>
        <strong>{label}</strong>
        <span className={styles.muted}>
          {at ? t.at(formatDateTime(at)) : t.none}
        </span>
      </span>
    </li>
  );
}

export function AgreementPanel({
  id,
  revision,
  learnerAt,
  tutorAt,
  status,
}: {
  id: string;
  revision: number;
  learnerAt: string | null;
  tutorAt: string | null;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [picked, setPicked] = useState("learner");
  const [note, setNote] = useState("");
  const { agreed, agreement: t } = usePageT().connections;
  // Only a side that has not agreed yet can be recorded.
  const side = learnerAt ? "tutor" : tutorAt ? "learner" : picked;
  const canRecord =
    (!learnerAt || !tutorAt) && ["INTRODUCED", "STARTED"].includes(status);

  return (
    <div className={styles.block}>
      <div className={styles.blockHead}>
        <h3>{t.title}</h3>
        <span className={styles.muted}>
          {agreed(Number(Boolean(learnerAt)) + Number(Boolean(tutorAt)))}
        </span>
      </div>
      <ul className={styles.parties}>
        <Party label={t.learner} at={learnerAt} />
        <Party label={t.tutor} at={tutorAt} />
      </ul>
      {canRecord ? (
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            setNote("");
            setOpen(true);
          }}
        >
          {t.record}
        </button>
      ) : (
        !learnerAt &&
        !tutorAt && <p className={styles.blockHint}>{t.introduceFirst}</p>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.record}
        description={t.help}
      >
        <OperationForm
          endpoint={`/api/admin/connections/${id}/confirmation`}
          body={() => ({ side, revision, note })}
          label={t.record}
          onDone={(message) => {
            setOpen(false);
            setToast(message);
          }}
        >
          <label className={styles.dialogField}>
            {t.side}
            <select value={side} onChange={(e) => setPicked(e.target.value)}>
              {!learnerAt && <option value="learner">{t.learner}</option>}
              {!tutorAt && <option value="tutor">{t.tutor}</option>}
            </select>
          </label>
          <label className={styles.dialogField}>
            {t.note}
            <textarea
              required
              minLength={3}
              maxLength={500}
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </OperationForm>
      </Dialog>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}

export function FeePanel({
  id,
  revision,
  status,
  confirmedAt,
  paidAt,
  method,
  reference,
  amount,
}: {
  id: string;
  revision: number;
  status: string;
  confirmedAt: string | null;
  paidAt: string | null;
  method: string;
  reference: string;
  amount: number;
}) {
  // Decided when the dialog opens: if the fee changes elsewhere meanwhile,
  // the form must not turn into the opposite action.
  const [action, setAction] = useState<"receive" | "reverse" | null>(null);
  const [toast, setToast] = useState("");
  const [payMethod, setPayMethod] = useState("transfer");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [paidOn, setPaidOn] = useState("");
  const locale = usePageLocale();
  const { fee: t, method: methods, payment } = usePageT().connections;
  const paid = status === "PAID";
  const reversing = action === "reverse";
  const money = moneyText(amount, locale) ?? "";

  return (
    <div className={styles.block}>
      <div className={styles.blockHead}>
        <h3>{t.title}</h3>
        <span
          className={`${styles.pill} ${paid ? styles.pillGood : confirmedAt ? styles.pillWarn : ""}`}
        >
          {payment[paid ? "PAID" : confirmedAt ? "UNPAID" : "NOT_DUE"]}
        </span>
      </div>
      <p className={styles.feeAmount}>{money}</p>
      <p className={styles.blockHint}>
        {paid
          ? [
              t.received(formatDateTime(paidAt)),
              method === "transfer" ? methods.transfer : methods.cash,
              reference,
            ]
              .filter(Boolean)
              .join(" · ")
          : confirmedAt
            ? t.due
            : t.notDue}
      </p>
      {confirmedAt && (
        <button
          type="button"
          className={paid ? styles.actionLink : styles.action}
          onClick={() => {
            setNote("");
            setRef("");
            setPaidOn("");
            setAction(paid ? "reverse" : "receive");
          }}
        >
          {paid ? t.reverse : t.receive}
        </button>
      )}
      <Dialog
        open={action !== null}
        onClose={() => setAction(null)}
        title={reversing ? t.reverse : t.receive}
        description={reversing ? t.reverseHelp : t.receiveHelp(money)}
      >
        <OperationForm
          endpoint={`/api/admin/connections/${id}/payment`}
          body={() => ({
            action,
            revision,
            method: payMethod,
            reference: ref,
            paidOn: paidOn ? new Date(paidOn).toISOString() : "",
            amount,
            note,
          })}
          label={reversing ? t.reverse : t.receive}
          danger={reversing}
          onDone={(message) => {
            setAction(null);
            setToast(message);
          }}
        >
          {!reversing && (
            <>
              <label className={styles.dialogField}>
                {t.method}
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  <option value="transfer">{methods.transfer}</option>
                  <option value="cash">{methods.cash}</option>
                </select>
              </label>
              <label className={styles.dialogField}>
                {t.time}
                <input
                  type="datetime-local"
                  required
                  value={paidOn}
                  onChange={(e) => setPaidOn(e.target.value)}
                />
              </label>
              <label className={styles.dialogField}>
                {t.reference}
                <input
                  required={payMethod === "transfer"}
                  minLength={payMethod === "transfer" ? 3 : undefined}
                  maxLength={120}
                  value={ref}
                  onChange={(e) => setRef(e.target.value)}
                />
              </label>
            </>
          )}
          <label className={styles.dialogField}>
            {reversing ? t.reason : t.note}
            <textarea
              required
              minLength={3}
              maxLength={500}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </OperationForm>
      </Dialog>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}
