"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import styles from "./admin.module.css";

const MARGIN = 12;

/**
 * A button that opens a small panel of controls under it. The browser's
 * popover closes it on Escape or an outside click and returns the focus;
 * opening it moves the focus to its first control.
 */
export function Popover({
  label,
  trigger,
  triggerClassName,
  className = "",
  children,
}: {
  label: string;
  trigger: ReactNode;
  triggerClassName: string;
  className?: string;
  children: ReactNode;
}) {
  const id = `${useId()}-panel`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  function position() {
    const panel = panelRef.current;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!panel || !rect) return;
    const left = Math.min(
      rect.left,
      window.innerWidth - panel.offsetWidth - MARGIN,
    );
    panel.style.top = `${rect.bottom + 6}px`;
    panel.style.left = `${Math.max(MARGIN, left)}px`;
    panel.style.maxHeight = `${Math.max(160, window.innerHeight - rect.bottom - 6 - MARGIN)}px`;
  }

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        popoverTarget={id}
        aria-expanded={open}
        aria-controls={id}
      >
        {trigger}
      </button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        className={`${styles.dropdownPanel} ${className}`}
        onToggle={(event) => {
          setOpen(event.newState === "open");
          if (event.newState !== "open") return;
          position();
          panelRef.current
            ?.querySelector<HTMLElement>("select, input, button")
            ?.focus();
        }}
      >
        {children}
      </div>
    </>
  );
}
