"use client";

import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useT } from "@/features/admin/i18n/client";

import styles from "./portal.module.css";

type Problem = "stale" | "failed" | "atLeastOne";

/**
 * Saves each choice at once. The page shows the choice straight away; saves
 * run one after another, so quick presses never overtake each other.
 */
function useSaved<T>(saved: T, body: (value: T, expected: T) => object) {
  const router = useRouter();
  const [value, setValue] = useState(saved);
  const [state, setState] = useState<"idle" | "saving" | "saved" | Problem>(
    "idle",
  );
  const wanted = useRef(saved);
  const stored = useRef(saved);
  const running = useRef(false);
  const key = JSON.stringify(saved);

  // After a reload of the data, show what the server has.
  useEffect(() => {
    if (running.current) return;
    const next = JSON.parse(key) as T;
    wanted.current = stored.current = next;
    setValue(next);
  }, [key]);

  async function run() {
    running.current = true;
    setState("saving");
    let problem: Problem | null = null;
    while (
      !problem &&
      JSON.stringify(wanted.current) !== JSON.stringify(stored.current)
    ) {
      const next = wanted.current;
      try {
        const response = await fetch("/api/account/tutor", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body(next, stored.current)),
        });
        if (response.status === 401) {
          window.location.assign("/login");
          return;
        }
        if (response.ok) stored.current = next;
        else problem = response.status === 409 ? "stale" : "failed";
      } catch {
        problem = "failed";
      }
    }
    running.current = false;
    if (problem) {
      wanted.current = stored.current;
      setValue(stored.current);
    }
    setState(problem ?? "saved");
    router.refresh();
  }

  function choose(next: T) {
    wanted.current = next;
    setValue(next);
    if (!running.current) void run();
  }
  return { value, latest: () => wanted.current, state, setState, choose };
}

function SaveState({ state }: { state: string }) {
  const t = useT().account.tutor;
  const messages: Record<string, string> = {
    saving: t.saving,
    saved: t.saved,
    stale: t.stale,
    failed: t.failed,
    atLeastOne: t.atLeastOne,
  };
  const problem = state in messages && state !== "saving" && state !== "saved";
  return (
    <p
      className={`${styles.saveState} ${problem ? styles.problem : ""}`}
      role="status"
    >
      {messages[state] ?? ""}
    </p>
  );
}

export function SchedulePicker({
  saved,
  options,
}: {
  saved: string[];
  options: { value: string; label: string }[];
}) {
  const t = useT().account.tutor;
  const { value, latest, state, setState, choose } = useSaved(
    saved,
    (slots, expected) => ({ slots, expected }),
  );
  function toggle(slot: string) {
    const current = latest();
    const next = options
      .map((option) => option.value)
      .filter((item) =>
        item === slot ? !current.includes(item) : current.includes(item),
      );
    if (next.length) choose(next);
    else setState("atLeastOne");
  }
  return (
    <>
      <div className={styles.chips} role="group" aria-label={t.schedule}>
        {options.map((option) => {
          const on = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(option.value)}
            >
              {on && <CircleCheck size={17} aria-hidden="true" />}
              {option.label}
            </button>
          );
        })}
      </div>
      <SaveState state={state} />
    </>
  );
}

export function TakingSwitch({ saved }: { saved: boolean }) {
  const t = useT().account.tutor;
  const { value, latest, state, choose } = useSaved(
    saved,
    (accepting, expected) => ({ accepting, expected }),
  );
  return (
    <>
      <div className={styles.taking}>
        <span aria-hidden="true">{value ? t.takingOn : t.takingOff}</span>
        <button
          type="button"
          role="switch"
          className={styles.switch}
          aria-checked={value}
          aria-label={t.takingOn}
          onClick={() => choose(!latest())}
        />
      </div>
      <SaveState state={state} />
    </>
  );
}
