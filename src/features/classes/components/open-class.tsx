"use client";

import { CalendarPlus, CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import admin from "@/features/admin/components/admin.module.css";
import { sendAdminJson } from "@/features/admin/components/api-client";
import { Toast } from "@/features/admin/components/toast";
import { refreshAdminSummary } from "@/features/admin/components/use-admin-summary";
import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { formatDate } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import type { TimetableAnswer, WaitingPair } from "../server/service";

import { clashText, excludedText, scheduleText } from "../text";
import { WEEKDAYS, addDays } from "../timetable";
import {
  CLASS_FORMATS,
  LESSON_MINUTES,
  MAX_LESSONS,
  MAX_PER_WEEK,
  earliestStart,
  isWebLink,
  type ClassFormat,
} from "../validation";
import styles from "./classes.module.css";
import { Field, FormModal, modalStyles as modal } from "./modal";

const OpenContext = createContext<(connection?: string) => void>(() => {});

/** Holds the one "open class" form that every button on the page opens. */
export function OpenClassProvider({
  pairs,
  children,
}: {
  pairs: WaitingPair[];
  children: ReactNode;
}) {
  const t = useT().classes.open;
  const [chosen, setChosen] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const router = useRouter();
  return (
    <OpenContext
      value={(connection) => setChosen(connection ?? pairs[0]?.id ?? null)}
    >
      {children}
      {chosen && (
        <ClassForm
          pairs={pairs}
          initial={chosen}
          onClose={() => setChosen(null)}
          onOpened={(name, id) => {
            setChosen(null);
            setToast(t.opened(name));
            refreshAdminSummary();
            // From an ended class, go to the one that follows it.
            if (window.location.pathname !== "/admin/classes")
              router.push(`/admin/classes/${id}`);
            router.refresh();
          }}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </OpenContext>
  );
}

export function OpenClassButton({
  connection,
  label,
  primary = false,
}: {
  connection?: string;
  label?: string;
  primary?: boolean;
}) {
  const t = useT().classes.open;
  const open = use(OpenContext);
  return (
    <button
      type="button"
      className={`${admin.button} ${primary ? admin.buttonPrimary : admin.buttonQuiet}`}
      onClick={() => open(connection)}
    >
      {primary && <CalendarPlus size={16} aria-hidden="true" />}
      {label ?? t.action}
    </button>
  );
}

const COUNTS = [...Array(MAX_PER_WEEK).keys()].map((index) => index + 1);

function ClassForm({
  pairs,
  initial,
  onClose,
  onOpened,
}: {
  pairs: WaitingPair[];
  initial: string;
  onClose: () => void;
  onOpened: (learnerName: string, id: string) => void;
}) {
  const locale = useAdminLocale();
  const t = useT().classes;
  const text = t.open;
  const goals = optionLabels(locale).goal;
  const formatOf = (id: string): ClassFormat =>
    pairs.find((pair) => pair.id === id)?.format ?? "online";

  const [connection, setConnection] = useState(initial);
  const [perWeek, setPerWeek] = useState(2);
  const [minutes, setMinutes] = useState<number>(LESSON_MINUTES[0]);
  const [count, setCount] = useState("16");
  const [from, setFrom] = useState(() => addDays(earliestStart(), 2));
  const [manual, setManual] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [time, setTime] = useState("19:45");
  const [choice, setChoice] = useState(0);
  const [target, setTarget] = useState("");
  const [format, setFormat] = useState<ClassFormat>(() => formatOf(initial));
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Asks again after the server found a clash the form did not know of. */
  const [round, setRound] = useState(0);
  const [checked, setChecked] = useState<{
    key: string;
    answer: TimetableAnswer | null;
    error: string;
  } | null>(null);
  const placeRef = useRef<HTMLInputElement>(null);

  const lessons = Number(count);
  const complete =
    Number.isInteger(lessons) &&
    lessons >= 1 &&
    lessons <= MAX_LESSONS &&
    from >= earliestStart();
  const slots = WEEKDAYS.filter((day) => days.includes(day)).map((weekday) => ({
    weekday,
    time,
  }));
  const ready = complete && (!manual || (slots.length > 0 && time !== ""));
  const question = ready
    ? JSON.stringify({
        connection,
        perWeek,
        minutes,
        count: lessons,
        from,
        format,
        slots: manual ? slots : null,
      })
    : null;
  const key = question && `${round} ${question}`;

  useEffect(() => {
    if (!question || !key) return;
    let current = true;
    // Waits for the end of typing, and drops answers that come too late.
    const timer = setTimeout(async () => {
      const result = await sendAdminJson(
        "/api/admin/classes/timetable",
        "POST",
        JSON.parse(question),
      );
      if (!current) return;
      setChoice(0);
      setChecked({
        key,
        answer: result.ok ? (result.data as unknown as TimetableAnswer) : null,
        error: result.ok ? "" : apiErrorText(result, locale),
      });
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, question, locale]);

  const fresh = checked !== null && checked.key === key;
  // An older answer stays on screen, dimmed, while the next one is made.
  const answer =
    ready && checked?.answer && Boolean(checked.answer.manual) === manual
      ? checked.answer
      : null;
  const wanted = manual ? slots : answer?.suggestions[choice]?.slots;
  const usable =
    fresh &&
    Boolean(answer) &&
    (manual ? answer?.manual?.clash === null : Boolean(wanted));

  async function submit() {
    if (!wanted) return;
    if (format === "online" && place.trim() && !isWebLink(place.trim())) {
      placeRef.current?.setCustomValidity(text.linkInvalid);
      placeRef.current?.reportValidity();
      return;
    }
    setBusy(true);
    setError("");
    const result = await sendAdminJson("/api/admin/classes", "POST", {
      connection,
      minutes,
      count: lessons,
      from,
      format,
      slots: wanted,
      target,
      place,
    });
    setBusy(false);
    if (result.ok) {
      const name = pairs.find((pair) => pair.id === connection)?.learnerName;
      onOpened(name ?? "", String(result.data.id));
      return;
    }
    setError(apiErrorText(result, locale));
    if (result.status === 409) setRound(round + 1);
  }

  return (
    <FormModal
      title={text.action}
      description={text.about}
      size="large"
      submitLabel={text.action}
      busy={busy}
      disabled={!usable}
      error={error || (fresh ? checked.error : "")}
      onSubmit={submit}
      onClose={onClose}
      extra={
        <button
          type="button"
          className={modal.button}
          data-extra
          onClick={() => setManual(!manual)}
        >
          {manual ? text.useSuggested : text.manual}
        </button>
      }
    >
      <Field label={text.pair}>
        <select
          value={connection}
          onChange={(event) => {
            setConnection(event.target.value);
            setFormat(formatOf(event.target.value));
          }}
        >
          {pairs.map((pair) => (
            <option key={pair.id} value={pair.id}>
              {text.pairName(
                pair.learnerName,
                pair.tutorName,
                labelOf(goals, pair.goal),
              )}
            </option>
          ))}
        </select>
      </Field>
      <div className={modal.four}>
        {/* By hand, the ticked days decide it. */}
        <Field label={text.perWeek}>
          <select
            value={manual ? slots.length : perWeek}
            disabled={manual}
            onChange={(event) => setPerWeek(Number(event.target.value))}
          >
            {(manual ? [slots.length] : COUNTS).map((value) => (
              <option key={value} value={value}>
                {text.lessons(value)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={text.minutes}>
          <select
            value={minutes}
            onChange={(event) => setMinutes(Number(event.target.value))}
          >
            {LESSON_MINUTES.map((value) => (
              <option key={value} value={value}>
                {text.minuteCount(value)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={text.count}>
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={MAX_LESSONS}
            value={count}
            onChange={(event) => setCount(event.target.value)}
          />
        </Field>
        <Field label={text.from}>
          <input
            type="date"
            required
            min={earliestStart()}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
      </div>

      {manual && (
        <>
          <fieldset>
            <legend className={modal.legend}>{text.days}</legend>
            <div className={modal.options}>
              {WEEKDAYS.map((day) => (
                <label key={day} className={modal.option}>
                  <input
                    type="checkbox"
                    checked={days.includes(day)}
                    onChange={() =>
                      setDays(
                        days.includes(day)
                          ? days.filter((item) => item !== day)
                          : [...days, day],
                      )
                    }
                  />
                  {t.weekdays[day]}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label={text.time}>
            <input
              type="time"
              required
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </Field>
        </>
      )}

      <div
        className={styles.answer}
        data-stale={(ready && !fresh) || undefined}
        role="status"
        aria-busy={ready && !fresh}
      >
        {!complete ? (
          <Nothing title={text.incomplete}>{text.incompleteHelp}</Nothing>
        ) : manual && !slots.length ? (
          <p className={styles.quiet}>{text.pickDay}</p>
        ) : !answer ? (
          <p className={styles.quiet}>{fresh ? "" : text.checking}</p>
        ) : answer.manual ? (
          <ManualResult result={answer.manual} />
        ) : (
          <Suggestions
            answer={answer}
            minutes={minutes}
            choice={choice}
            onChoose={setChoice}
          />
        )}
      </div>

      <div className={modal.two}>
        <Field label={text.target}>
          <input
            type="text"
            required
            maxLength={60}
            placeholder={text.targetExample}
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
        </Field>
        <Field label={text.format}>
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value as ClassFormat)}
          >
            {CLASS_FORMATS.map((value) => (
              <option key={value} value={value}>
                {t.format[value]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label={format === "online" ? text.link : text.address}
        hint={text.later}
      >
        <input
          ref={placeRef}
          type="text"
          inputMode={format === "online" ? "url" : undefined}
          maxLength={200}
          value={place}
          onChange={(event) => {
            event.target.setCustomValidity("");
            setPlace(event.target.value);
          }}
        />
      </Field>
    </FormModal>
  );
}

function Nothing({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.nothing}>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}

function ManualResult({
  result,
}: {
  result: NonNullable<TimetableAnswer["manual"]>;
}) {
  const t = useT().classes;
  if (result.clash)
    return (
      <p className={`${modal.notice} ${modal.warning}`}>
        <strong>{t.open.clashes(result.clashes)}</strong>{" "}
        {clashText(result.clash, t)}
      </p>
    );
  return (
    <>
      <p className={styles.fits}>
        <CircleCheck size={18} aria-hidden="true" />
        {t.open.range(formatDate(result.first), formatDate(result.last))},{" "}
        {t.open.noClash}.
      </p>
      <Skipped names={result.skipped} />
    </>
  );
}

function Skipped({ names }: { names: string[] }) {
  const t = useT().classes.open;
  if (!names.length) return null;
  return <p className={styles.quiet}>{t.skipped(names.join(", "))}</p>;
}

function Suggestions({
  answer,
  minutes,
  choice,
  onChoose,
}: {
  answer: TimetableAnswer;
  minutes: number;
  choice: number;
  onChoose: (index: number) => void;
}) {
  const t = useT().classes;
  const text = t.open;
  const { suggestions, learnerName, tutorName } = answer;
  const reasons = excludedText(answer.excluded, answer, t);
  return (
    <>
      <fieldset>
        <legend className={modal.legend}>{text.suggested}</legend>
        {suggestions.length ? (
          <div className={styles.suggestions}>
            {suggestions.map((item, index) => (
              <label
                key={scheduleText(item.slots, minutes, t)}
                className={modal.option}
              >
                <input
                  type="radio"
                  name="timetable"
                  checked={index === choice}
                  onChange={() => onChoose(index)}
                />
                <span className={styles.suggestion}>
                  <strong>{scheduleText(item.slots, minutes, t)}</strong>
                  <small>
                    {text.range(formatDate(item.first), formatDate(item.last))},{" "}
                    {text.noClash}
                  </small>
                </span>
                {index === 0 && (
                  <span className={`${styles.tag} ${styles.good}`}>
                    {text.best}
                  </span>
                )}
              </label>
            ))}
            <Skipped names={suggestions[choice]?.skipped ?? []} />
          </div>
        ) : !answer.learnerReady ? (
          <Nothing title={text.learnerNotReady(learnerName)}>
            {text.learnerNotReadyHelp}
          </Nothing>
        ) : !answer.tutorReady ? (
          <Nothing title={text.tutorNotReady(tutorName)}>
            {text.tutorNotReadyHelp}
          </Nothing>
        ) : (
          <Nothing title={text.none}>{text.noneHelp}</Nothing>
        )}
      </fieldset>
      {reasons.length > 0 && (
        <details
          className={styles.excluded}
          open={!suggestions.length || undefined}
        >
          <summary>{text.excluded(answer.excluded.length)}</summary>
          <ul>
            {reasons.map(({ reason, hours }) => (
              <li key={reason}>
                <strong>{hours}</strong>
                <small>{reason}</small>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
