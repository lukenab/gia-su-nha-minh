"use client";
/*
 * What the team can do with one account: send a password link, suspend,
 * reopen or close it. Every action opens a dialog that says what happens.
 */
import { Ellipsis } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import type { AccountState, ManageAccount } from "@/features/accounts/manage";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { usePageLocale, usePageT } from "@/features/admin/i18n/client";

import { sendAdminJson } from "./api-client";
import { Dialog } from "./detail-controls";
import styles from "./detail.module.css";
import { DropdownMenu } from "./dropdown-menu";
import { Toast } from "./toast";

type Action = ManageAccount["action"];
const LIST = "/admin/accounts";

export function AccountActions({
  id,
  email,
  state,
  record,
}: {
  id: string;
  email: string;
  state: AccountState;
  /** The person's profile or latest request. */
  record?: { label: string; href: string };
}) {
  const router = useRouter();
  const locale = usePageLocale();
  const messages = usePageT();
  const t = messages.accounts.actions;
  const locked = useRef(false);
  const [open, setOpen] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const main: Action | null =
    state === "active"
      ? "password_link"
      : state === "suspended"
        ? "restore"
        : null;
  const item = (action: Action, tone?: "danger") => ({
    label: t[action].label,
    tone,
    onSelect: () => start(action),
  });

  function start(action: Action) {
    setReason("");
    setError("");
    setOpen(action);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!open || locked.current) return;
    if (open === "suspend" && reason.trim().length < 3) {
      setError(t.reasonMissing);
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    const body: ManageAccount =
      open === "suspend" ? { action: open, reason } : { action: open };
    const result = await sendAdminJson(
      `/api/admin/accounts/${id}`,
      "PATCH",
      body,
    );
    setBusy(false);
    locked.current = false;
    if (result.ok) {
      setOpen(null);
      // This page no longer exists once the account is closed.
      if (open === "close") router.replace(LIST);
      else setToast(t[open].done);
      router.refresh();
    } else {
      setError(apiErrorText(result, locale));
      if (result.status === 409) router.refresh();
    }
  }

  return (
    <>
      {main && (
        <button
          type="button"
          className={styles.action}
          onClick={() => start(main)}
        >
          {t[main].label}
        </button>
      )}
      <DropdownMenu
        label={t.more}
        triggerLabel={t.more}
        triggerClassName={`${styles.action} ${styles.actionIcon}`}
        trigger={<Ellipsis size={16} aria-hidden="true" />}
        groups={[
          [
            ...(record ? [record] : []),
            ...(state === "active" ? [item("suspend")] : []),
          ],
          [item("close", "danger")],
        ].filter((group) => group.length)}
      />
      <Dialog
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open ? t[open].label : ""}
        description={open ? t[open].help(email) : undefined}
      >
        {open && (
          <form className={styles.dialogForm} onSubmit={submit}>
            {open === "suspend" && (
              <label className={styles.dialogField}>
                {t.reason}
                <textarea
                  value={reason}
                  maxLength={1000}
                  rows={3}
                  required
                  disabled={busy}
                  autoFocus
                  onChange={(event) => setReason(event.target.value)}
                />
                <small>{t.reasonHint}</small>
              </label>
            )}
            {error && (
              <p role="alert" className={styles.dialogError}>
                {error}
              </p>
            )}
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.action}
                onClick={() => setOpen(null)}
              >
                {messages.records.dialog.cancel}
              </button>
              <button
                type="submit"
                className={`${styles.action} ${open === "suspend" || open === "close" ? styles.actionDanger : styles.actionPrimary}`}
                disabled={busy}
              >
                {busy ? t.working : t[open].submit}
              </button>
            </div>
          </form>
        )}
      </Dialog>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
