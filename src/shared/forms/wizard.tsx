"use client";

import { useEffect, useRef } from "react";

import { PaperPlane } from "@/features/landing/components/art";
import { ArrowRight, Check } from "@/features/landing/components/icons";

import styles from "./form.module.css";

export type WizardStep = {
  id: string;
  title: string;
  description: string;
  /** Shorter label for the progress bar when the title is long. */
  short?: string;
};

type WizardProps = {
  compact?: boolean;
  steps: WizardStep[];
  current: number;
  onBack: () => void;
  onNext: () => void;
  submitting: boolean;
  submitLabel: string;
  formError?: string;
  children: React.ReactNode;
};

/**
 * Multi-step form on a notebook sheet: progress indicator, step heading and navigation.
 * Moving between steps focuses the new heading so keyboard and screen reader
 * users land at the start of the step.
 */
export function Wizard({
  compact = false,
  steps,
  current,
  onBack,
  onNext,
  submitting,
  submitLabel,
  formError,
  children,
}: WizardProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const step = steps[current];
  const isLast = current === steps.length - 1;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus();
  }, [current]);

  return (
    <form
      className={[styles.panel, compact && styles.compact]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onNext();
      }}
    >
      <PaperPlane className={styles.plane} />
      <ol className={styles.progress} aria-label="Tiến độ">
        {steps.map((item, index) => (
          <li
            key={item.id}
            data-state={
              index < current ? "done" : index === current ? "current" : "todo"
            }
            aria-current={index === current ? "step" : undefined}
          >
            <span className={styles.progressDot} aria-hidden="true">
              {index < current ? <Check /> : index + 1}
            </span>
            <span className={styles.progressLabel}>
              {item.short ?? item.title}
            </span>
          </li>
        ))}
      </ol>
      <div className={styles.stepHead}>
        <h2 ref={heading} tabIndex={-1}>
          <span className={styles.srOnly}>
            Bước {current + 1}/{steps.length}:{" "}
          </span>
          {step.title}
        </h2>
        <p>{step.description}</p>
      </div>

      <div className={styles.stepBody} key={step.id}>
        {children}
      </div>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <div className={styles.nav}>
        {current > 0 ? (
          <button type="button" className={styles.back} onClick={onBack}>
            ← Quay lại
          </button>
        ) : (
          <span />
        )}
        <button type="submit" className={styles.next} disabled={submitting}>
          {submitting ? "Đang gửi…" : isLast ? submitLabel : "Tiếp tục"}
          {!submitting && <ArrowRight />}
        </button>
      </div>
    </form>
  );
}

/** Focus the first field that has an error, after React has rendered it. */
export function focusFirstError(ids: string[]) {
  requestAnimationFrame(() => {
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) {
        element.focus();
        element.scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
    }
  });
}
