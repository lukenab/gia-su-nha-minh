"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/features/admin/i18n/client";

import { START_TIMES, WEEKDAYS, hourKey, slotOfKey } from "../timetable";
import styles from "./classes.module.css";
import { FormModal, modalStyles as modal } from "./modal";

/** The weekly free hours of the signed-in person, with a form to change them. */
export function HoursCard({
  role,
  saved,
  used = [],
  locked,
  registered,
  className,
  buttonClass,
}: {
  role: "learner" | "tutor";
  saved: string[];
  /** Cells in which the tutor already has lessons. */
  used?: string[];
  /** Shown instead of the button while the hours cannot be changed. */
  locked?: string;
  /** Wider time slots from the form, until exact hours are chosen. */
  registered?: string;
  className?: string;
  buttonClass?: string;
}) {
  const t = useT().classes;
  const text = t.hours;
  const words = text[role];
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const days = WEEKDAYS.map((day) => ({
    day,
    times: saved.map(slotOfKey).filter((slot) => slot.weekday === day),
  })).filter(({ times }) => times.length);

  return (
    <section className={className}>
      <div className={styles.cardHead}>
        <div>
          <h2>{words.title}</h2>
          <p>{words.card}</p>
        </div>
        {!locked && (
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setDone(false);
              setOpen(true);
            }}
          >
            {saved.length ? text.edit : text.choose}
          </button>
        )}
      </div>
      {days.length ? (
        <dl className={styles.week}>
          {days.map(({ day, times }) => (
            <div key={day}>
              <dt>{t.weekdays[day]}</dt>
              <dd>{times.map((slot) => slot.time).join(", ")}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className={styles.nothing}>
          <strong>{text.none}</strong>
          <p>
            {locked ?? text.noneHelp}
            {registered && ` ${text.registered(registered)}`}
          </p>
        </div>
      )}
      <p className={styles.saved} role="status">
        {done ? text.saved : ""}
      </p>
      {open && (
        <HoursForm
          role={role}
          saved={saved}
          used={used}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            setDone(true);
          }}
        />
      )}
    </section>
  );
}

function HoursForm({
  role,
  saved,
  used,
  onClose,
  onSaved,
}: {
  role: "learner" | "tutor";
  saved: string[];
  used: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT().classes;
  const text = t.hours;
  const router = useRouter();
  const [hours, setHours] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!hours.length) {
      setError(text.pickOne);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/hours", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours, expected: saved }),
      });
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (response.ok) {
        router.refresh();
        onSaved();
        return;
      }
      setError(response.status === 409 ? text.stale : text.failed);
    } catch {
      setError(text.failed);
    }
    setBusy(false);
  }

  return (
    <FormModal
      title={text[role].title}
      description={text[role].about}
      size="large"
      submitLabel={text[role].save}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <table className={modal.grid}>
        <thead>
          <tr>
            <td>
              <span className={modal.hidden}>{text.start}</span>
            </td>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col">
                <abbr title={t.weekdays[day]}>{t.weekdaysShort[day]}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {START_TIMES.map((time) => (
            <tr key={time}>
              <th scope="row">{time}</th>
              {WEEKDAYS.map((weekday) => {
                const key = hourKey({ weekday, time });
                const taken = used.includes(key);
                const name = text.cell(t.weekdays[weekday] ?? "", time);
                return (
                  <td key={key}>
                    <label
                      className={`${modal.cell} ${taken ? modal.used : ""}`}
                    >
                      <input
                        type="checkbox"
                        aria-label={taken ? `${name}, ${text.used}` : name}
                        checked={hours.includes(key)}
                        onChange={() =>
                          setHours(
                            hours.includes(key)
                              ? hours.filter((item) => item !== key)
                              : [...hours, key],
                          )
                        }
                      />
                    </label>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={modal.notice}>{text[role].note}</p>
    </FormModal>
  );
}
