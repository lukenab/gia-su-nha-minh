"use client";

import { X } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { useT } from "@/features/admin/i18n/client";

import styles from "./modal.module.css";

/** Opens the dialog while mounted; closing it gives the focus back. */
function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    // The browser would start on the close button.
    const first = dialog.querySelector<HTMLElement>(
      "[data-autofocus], [data-body] :is(input, select, textarea):enabled",
    );
    // Of a group of choices, the chosen one.
    const chosen =
      first instanceof HTMLInputElement && first.type === "radio"
        ? dialog.querySelector<HTMLElement>("[data-body] input:checked")
        : null;
    (chosen ?? first)?.focus();
    return () => dialog.close();
  }, []);
  return ref;
}

/**
 * Escape as a key: browsers may close a dialog without asking the page, or
 * close two at once, when they handle the key themselves.
 */
function onEscape(event: KeyboardEvent, action: () => void) {
  if (event.key !== "Escape") return;
  event.preventDefault();
  event.stopPropagation();
  action();
}

/** A short question before something that is hard to undo. */
export function Confirm({
  title,
  text,
  backLabel,
  actionLabel,
  busy = false,
  error,
  onBack,
  onConfirm,
}: {
  title: string;
  text: ReactNode;
  backLabel: string;
  actionLabel: string;
  busy?: boolean;
  error?: string;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const ref = useModal();
  const id = useId();
  return (
    <dialog
      ref={ref}
      className={`${styles.modal} ${styles.small}`}
      aria-labelledby={id}
      onKeyDown={(event) => onEscape(event, onBack)}
      // The back gesture on phones.
      onCancel={(event) => {
        event.preventDefault();
        onBack();
      }}
      onClose={onBack}
    >
      <div className={styles.head}>
        <div>
          <h2 id={id}>{title}</h2>
          <p>{text}</p>
        </div>
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.foot}>
        <button
          type="button"
          className={styles.button}
          onClick={onBack}
          data-autofocus
        >
          {backLabel}
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.danger}`}
          disabled={busy}
          onClick={onConfirm}
        >
          {actionLabel}
        </button>
      </div>
    </dialog>
  );
}

/**
 * A form in the middle of the screen; mount it to open it. The close button,
 * Escape and a click outside ask first once something was changed, "Cancel"
 * closes at once.
 */
export function FormModal({
  title,
  description,
  size = "normal",
  submitLabel,
  danger = false,
  busy,
  disabled = false,
  error,
  extra,
  confirm,
  view = false,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description?: ReactNode;
  size?: "small" | "normal" | "large";
  submitLabel: string;
  danger?: boolean;
  busy: boolean;
  /** The form cannot be sent yet. */
  disabled?: boolean;
  error?: string;
  /** Another button, before "Cancel". */
  extra?: ReactNode;
  /** A `Confirm` shown on top of this form. */
  confirm?: ReactNode;
  /** Only shows something: one button, which closes it. */
  view?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useT().classes.modal;
  const ref = useModal();
  const id = useId();
  const changed = useRef(false);
  /** The press began outside, so it is not the end of selecting text. */
  const pressedOutside = useRef(false);
  const [asking, setAsking] = useState(false);

  function tryClose() {
    if (busy) return;
    if (changed.current) setAsking(true);
    else onClose();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && !disabled) onSubmit();
  }

  return (
    <dialog
      ref={ref}
      className={`${styles.modal} ${styles[size]}`}
      aria-labelledby={id}
      aria-describedby={description ? `${id}-about` : undefined}
      onKeyDown={(event) => onEscape(event, tryClose)}
      onCancel={(event) => {
        event.preventDefault();
        tryClose();
      }}
      // Browsers let a second back gesture through: open it again and ask.
      onClose={() => {
        if (ref.current?.isConnected && !ref.current.open) {
          ref.current.showModal();
          tryClose();
        }
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOutside.current)
          tryClose();
      }}
    >
      <form
        onSubmit={submit}
        onChange={() => {
          changed.current = true;
        }}
      >
        <div className={styles.head}>
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p id={`${id}-about`}>{description}</p>}
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label={t.close}
            onClick={tryClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.body} data-body>
          {children}
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.foot}>
          {extra}
          {!view && (
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={onClose}
            >
              {t.cancel}
            </button>
          )}
          <button
            type="submit"
            className={`${styles.button} ${danger ? styles.danger : styles.primary}`}
            disabled={busy || disabled}
            data-autofocus={view || undefined}
          >
            {busy ? t.saving : submitLabel}
          </button>
        </div>
      </form>
      {asking && (
        <Confirm
          title={t.discardTitle}
          text={t.discardText}
          backLabel={t.keep}
          actionLabel={t.discard}
          onBack={() => setAsking(false)}
          onConfirm={onClose}
        />
      )}
      {confirm}
    </dialog>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export { styles as modalStyles };
