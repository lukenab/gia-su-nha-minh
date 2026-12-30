"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { useT } from "@/features/admin/i18n/client";

import styles from "./auth.module.css";

const OK_VISIBLE_MS = 6000;

/**
 * Message at the top right of the sign-in pages. It stays next to the form in
 * the document, so screen readers and the Tab key meet it before the fields.
 * Errors stay until closed or until the form is sent again; good news leaves
 * by itself, but not while the pointer or the focus is on it.
 */
export function AuthToast({
  tone,
  title,
  onClose,
  children,
}: {
  tone: "error" | "ok";
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useT().auth;
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const element = panel.current;
    if (tone === "error" || !element) return;
    let timer: ReturnType<typeof setTimeout>;
    const start = () => {
      clearTimeout(timer);
      if (element.matches(":hover, :focus-within")) return;
      timer = setTimeout(() => close.current(), OK_VISIBLE_MS);
    };
    // The focus has moved on only after `focusout`.
    const later = () => setTimeout(start);
    const stop = () => clearTimeout(timer);
    start();
    element.addEventListener("pointerenter", stop);
    element.addEventListener("pointerleave", start);
    element.addEventListener("focusin", stop);
    element.addEventListener("focusout", later);
    return () => {
      stop();
      element.removeEventListener("pointerenter", stop);
      element.removeEventListener("pointerleave", start);
      element.removeEventListener("focusin", stop);
      element.removeEventListener("focusout", later);
    };
  }, [tone]);

  return (
    <div ref={panel} className={styles.toast} data-tone={tone}>
      <span className={styles.toastIcon} aria-hidden="true">
        {tone === "error" ? <CircleAlert /> : <CircleCheck />}
      </span>
      <div role={tone === "error" ? "alert" : "status"}>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
      <button type="button" onClick={onClose} aria-label={t.dismiss}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
