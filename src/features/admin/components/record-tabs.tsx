"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

import styles from "./tutor-profile.module.css";

export type RecordTab = {
  key: string;
  label: string;
  /** A short state next to the label, e.g. "2/3". */
  state?: string;
  /** Something in this tab waits for an answer; read out by screen readers. */
  waiting?: string;
  content: ReactNode;
};

/**
 * The parts of a record page. The open one is in the address, so reloading or
 * going back keeps it; the first tab needs no parameter.
 */
export function RecordTabs({
  label,
  tabs,
  aside,
}: {
  label: string;
  tabs: RecordTab[];
  /** Beside every tab. */
  aside: ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const asked = useSearchParams().get("tab");
  const open = tabs.find((tab) => tab.key === asked) ?? tabs[0];
  if (!open) return null;

  function choose(key: string) {
    window.history.replaceState(
      null,
      "",
      key === tabs[0]?.key ? window.location.pathname : `?tab=${key}`,
    );
  }
  function onKeyDown(event: KeyboardEvent) {
    const now = tabs.findIndex((tab) => tab === open);
    const next = {
      ArrowRight: (now + 1) % tabs.length,
      ArrowLeft: (now - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    const tab = next === undefined ? undefined : tabs[next];
    if (!tab || next === undefined) return;
    event.preventDefault();
    choose(tab.key);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  }

  return (
    <>
      <div
        ref={list}
        className={styles.tabs}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`${id}-${tab.key}`}
            aria-selected={tab === open}
            aria-controls={`${id}-panel`}
            tabIndex={tab === open ? 0 : -1}
            onClick={() => choose(tab.key)}
          >
            {tab.label}
            {tab.state && <span className={styles.tabState}>{tab.state}</span>}
            {tab.waiting && (
              <span className={styles.waiting}>
                <span className={styles.hidden}>{tab.waiting}</span>
              </span>
            )}
          </button>
        ))}
      </div>
      <div className={styles.columns}>
        <div
          id={`${id}-panel`}
          className={styles.column}
          role="tabpanel"
          aria-labelledby={`${id}-${open.key}`}
          tabIndex={-1}
        >
          {open.content}
        </div>
        {aside}
      </div>
    </>
  );
}
