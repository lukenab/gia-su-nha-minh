"use client";
/*
 * Account of a learner or tutor on their admin page: its state, and the
 * button that sends the activation link. The link can also be copied for
 * another channel; both ways lead to the same single-use link.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import type { AccountAccess } from "@/features/accounts/access";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { usePageLocale, usePageT } from "@/features/admin/i18n/client";
import { formatDateTime } from "@/shared/lib/format";

import { sendAdminJson } from "./api-client";
import { Dialog } from "./detail-controls";
import styles from "./detail.module.css";
import { Toast } from "./toast";

const PILLS = {
  none: "",
  expired: styles.pillWarn,
  sent: "",
  unsent: styles.pillWarn,
  active: styles.pillGood,
  suspended: styles.pillWarn,
};

export function AccountAccessPanel({
  endpoint,
  access,
  defaultEmail,
  canIssue,
  listHref,
}: {
  endpoint: string;
  access: AccountAccess;
  /** Email from the form the person sent; learners may have left it out. */
  defaultEmail: string;
  canIssue: boolean;
  /** On the account's own page: where to go when the email changes it. */
  listHref?: string;
}) {
  const router = useRouter();
  const locale = usePageLocale();
  const { access: t, dialog } = usePageT().records;
  const locked = useRef(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const known = access.state === "none" ? defaultEmail : access.email;
  const waiting = access.state === "sent" && access;
  const state = waiting && !waiting.emailed ? "unsent" : access.state;
  const again = access.state === "sent" || access.state === "expired";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(endpoint, "POST", { email });
    setBusy(false);
    locked.current = false;
    if (result.ok) {
      setOpen(false);
      setToast(
        result.data.state === "active"
          ? t.linked
          : result.data.emailed
            ? t.sent
            : t.notEmailed,
      );
      // A corrected email makes a new account, so this page is gone.
      if (listHref && email.trim().toLowerCase() !== known)
        router.replace(listHref);
      router.refresh();
    } else {
      setError(apiErrorText(result, locale));
      if (result.status === 409) router.refresh();
    }
  }

  return (
    <div className={styles.access}>
      <p>
        <span className={`${styles.pill} ${PILLS[state]}`}>
          {t.states[state]}
        </span>
      </p>
      {known && <p className={styles.accessEmail}>{known}</p>}
      <p className={styles.blockHint}>
        {access.state === "active" || access.state === "suspended"
          ? (access.state === "active" ? t.activeSince : t.suspendedSince)(
              formatDateTime(access.at),
            )
          : waiting
            ? `${waiting.emailed ? "" : `${t.copyInstead} `}${t.until(formatDateTime(waiting.until))}`
            : access.state === "expired"
              ? t.expired
              : known
                ? t.willSend
                : t.noEmail}
      </p>
      {canIssue && !["active", "suspended"].includes(access.state) && (
        <div className={styles.accessActions}>
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              setEmail(known);
              setError("");
              setOpen(true);
            }}
          >
            {again ? t.again : t.issue}
          </button>
          {waiting && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(window.location.origin + waiting.path)
                  .then(() => setCopied(true));
              }}
            >
              <span aria-live="polite">{copied ? t.copied : t.copy}</span>
            </button>
          )}
        </div>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={again ? t.againTitle : t.issue}
        description={again ? t.againHelp : t.help}
      >
        <form className={styles.dialogForm} onSubmit={submit}>
          <label className={styles.dialogField}>
            {t.email}
            <input
              type="email"
              required
              maxLength={120}
              autoComplete="off"
              value={email}
              disabled={busy}
              autoFocus
              onChange={(event) => setEmail(event.target.value)}
            />
            <small>{t.emailHint}</small>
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
              {dialog.cancel}
            </button>
            <button
              type="submit"
              className={`${styles.action} ${styles.actionPrimary}`}
              disabled={busy}
            >
              {busy ? t.sending : t.send}
            </button>
          </div>
        </form>
      </Dialog>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}
