"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { sendAdminJson } from "@/features/admin/components/api-client";
import { Toast } from "@/features/admin/components/toast";
import { useT } from "@/features/admin/i18n/client";
import { todayInVietnam } from "@/shared/lib/format";

import type { Room, RoomLesson, RoomTest, RoomUnit } from "../room";
import type { TimeAnswer } from "../server/teaching";
import type { TeachingInput } from "../validation";

import { contentOf, currentUnit } from "../room";
import { shortDate, shortTime, span } from "../text";
import { TRAVEL_MINUTES, addDays, dayOf, lessonAt, timeOf } from "../timetable";
import {
  MARKS,
  MAX_ALL_LESSONS,
  MAX_MATERIALS,
  isWebLink,
} from "../validation";
import { Confirm, Field, FormModal, modalStyles as modal } from "./modal";
import styles from "./room.module.css";

/** What is open in the middle of the screen. */
export type RoomForm =
  | { kind: "mark" | "leave" | "makeup"; lesson: RoomLesson }
  | { kind: "edit"; lesson: RoomLesson; move?: boolean }
  | { kind: "unit"; unit: RoomUnit | null }
  | { kind: "test"; test: RoomTest | null }
  | { kind: "add" | "remark" | "place" };

type FormProps = {
  room: Room;
  busy: boolean;
  error: string;
  save: (input: TeachingInput, message: string) => void;
  onClose: () => void;
};

/**
 * The forms of a tutor's classes. `open` shows one; `forms` belongs at the
 * end of the page, with the toast that says it was saved.
 */
export function useRoomForms() {
  const t = useT().teaching;
  const router = useRouter();
  const [opened, setOpened] = useState<{ room: Room; form: RoomForm }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  /** Newest version of each class, until the page has loaded it as well. */
  const revisions = useRef(new Map<string, number>());

  const open = useCallback((room: Room, form: RoomForm) => {
    setError("");
    setOpened({ room, form });
  }, []);

  const send = useCallback(
    async (room: Room, input: TeachingInput, message: string) => {
      setBusy(true);
      setError("");
      const result = await sendAdminJson(
        `/api/account/classes/${room.id}`,
        "PATCH",
        {
          revision: Math.max(
            room.revision,
            revisions.current.get(room.id) ?? 0,
          ),
          input,
        },
      );
      setBusy(false);
      if (result.ok) {
        revisions.current.set(room.id, Number(result.data.revision));
        setOpened(undefined);
        setToast(message);
        router.refresh();
        return;
      }
      const clash = /clashes/.test(result.error);
      const text = clash
        ? t.errors.clash
        : result.status === 409 || result.status === 404
          ? t.errors.stale
          : result.status === 400 || result.status === 422
            ? t.errors.invalid
            : result.status === 0
              ? t.errors.offline
              : t.errors.failed;
      setError(text);
      // Without a form there is nowhere else to say it.
      if (input.action === "shiftUnit") setToast(text);
      if (!clash && result.status === 409) router.refresh();
    },
    [router, t],
  );

  const close = () => setOpened(undefined);
  const forms: ReactNode = (
    <>
      {opened && (
        <OpenForm
          key={`${opened.form.kind}-${"lesson" in opened.form ? opened.form.lesson.id : ""}`}
          form={opened.form}
          room={opened.room}
          busy={busy}
          error={error}
          save={(input, message) => void send(opened.room, input, message)}
          onClose={close}
          onOpen={(form) => open(opened.room, form)}
        />
      )}
      {toast && (
        <Toast key={toast} message={toast} onDismiss={() => setToast("")} />
      )}
    </>
  );
  return { open, send, busy, forms };
}

function OpenForm({
  form,
  onOpen,
  ...props
}: FormProps & { form: RoomForm; onOpen: (form: RoomForm) => void }) {
  switch (form.kind) {
    case "mark":
      return <MarkForm {...props} lesson={form.lesson} />;
    case "leave":
      return (
        <LeaveForm
          {...props}
          lesson={form.lesson}
          onMove={() =>
            onOpen({ kind: "edit", lesson: form.lesson, move: true })
          }
        />
      );
    case "makeup":
      return <AddForm {...props} missed={form.lesson} />;
    case "add":
      return <AddForm {...props} />;
    case "edit":
      return <EditForm {...props} lesson={form.lesson} move={form.move} />;
    case "unit":
      return <UnitForm {...props} unit={form.unit} />;
    case "test":
      return <TestForm {...props} test={form.test} />;
    case "remark":
      return <RemarkForm {...props} />;
    case "place":
      return <PlaceForm {...props} />;
  }
}

/* ------------------------------ parts ------------------------------ */

function About({ room, lesson }: { room: Room; lesson: RoomLesson }) {
  const { classes, teaching } = useT();
  return (
    <>
      {room.learner} · {contentOf(room, lesson) || teaching.lessons.noContent}
      <br />
      {shortTime(lesson.at, classes)}–
      {timeOf(lesson.at + room.minutes * 60_000)}
    </>
  );
}

function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly (readonly [T, string])[];
  value: T | "";
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={modal.legend}>{legend}</legend>
      <div className={modal.options}>
        {options.map(([key, label]) => (
          <label key={key} className={modal.option}>
            <input
              type="radio"
              name={name}
              required
              checked={value === key}
              onChange={() => onChange(key)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Tick({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={modal.option}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.tick}>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

type Time = { day: string; time: string };

/** Day and start time, checked against the lessons of both people. */
function useTime(room: Room, lesson: string | null, initial: Time, on = true) {
  const [value, setValue] = useState(initial);
  const [answer, setAnswer] = useState<{
    question: string;
    /** Null when the check itself failed; saving checks again. */
    data: TimeAnswer | null;
  }>();
  const complete = Boolean(value.day && value.time);
  const at = complete ? lessonAt(value.day, value.time) : 0;
  const past = complete && at <= room.readAt;
  const question =
    on && complete && !past ? JSON.stringify({ lesson, ...value }) : "";

  useEffect(() => {
    if (!question) return;
    let current = true;
    // Waits for the end of typing, and drops answers that come too late.
    const timer = setTimeout(async () => {
      const result = await sendAdminJson(
        `/api/account/classes/${room.id}/time`,
        "POST",
        JSON.parse(question),
      );
      if (current)
        setAnswer({
          question,
          data: result.ok ? (result.data as unknown as TimeAnswer) : null,
        });
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [question, room.id]);

  const fresh = answer?.question === question ? answer : undefined;
  return {
    value,
    setValue,
    past,
    fresh,
    /** Whether the form may be sent as far as the time is concerned. */
    ready: Boolean(question && fresh && !fresh.data?.clash),
  };
}

function TimeFields({
  room,
  state,
  dayLabel,
}: {
  room: Room;
  state: ReturnType<typeof useTime>;
  dayLabel: string;
}) {
  const { classes, teaching } = useT();
  const t = teaching.time;
  const { value, setValue, past, fresh } = state;
  const clash = fresh?.data?.clash;
  const today = dayOf(room.readAt);
  return (
    <>
      <div className={modal.two}>
        <Field label={dayLabel}>
          <input
            type="date"
            required
            min={today}
            max={addDays(today, 365)}
            value={value.day}
            onChange={(event) =>
              setValue({ ...value, day: event.target.value })
            }
          />
        </Field>
        <Field label={t.start}>
          <input
            type="time"
            required
            value={value.time}
            onChange={(event) =>
              setValue({ ...value, time: event.target.value })
            }
          />
        </Field>
      </div>
      <div className={styles.check} role="status">
        {past ? (
          <p className={`${modal.notice} ${modal.warning}`}>{t.past}</p>
        ) : !fresh ? (
          <p className={modal.notice}>{t.checking}</p>
        ) : !fresh.data ? (
          <p className={modal.notice}>{t.unchecked}</p>
        ) : clash ? (
          <>
            <p className={`${modal.notice} ${modal.warning}`}>
              <strong>{t.clash}</strong>{" "}
              {clash.travel && `${t.travel(TRAVEL_MINUTES)} `}
              {clash.own
                ? t.own(
                    clash.learner,
                    `${span(clash.at, clash.minutes)}, ${shortDate(clash.at)}`,
                  )
                : t.learner(room.learner)}
            </p>
            {fresh.data.near.length ? (
              <div>
                <p className={modal.legend}>{t.near}</p>
                <div className={styles.near}>
                  {fresh.data.near.map((at) => (
                    <button
                      key={at}
                      type="button"
                      className={modal.button}
                      onClick={() =>
                        setValue({ day: dayOf(at), time: timeOf(at) })
                      }
                    >
                      {shortTime(at, classes)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className={modal.notice}>{t.noNear}</p>
            )}
          </>
        ) : (
          <p className={modal.notice}>{t.free}</p>
        )}
        {fresh?.data?.holiday && (
          <p className={`${modal.notice} ${modal.warning}`}>
            {t.holiday(fresh.data.holiday)}
          </p>
        )}
      </div>
    </>
  );
}

/* ------------------------------ lessons ------------------------------ */

type Mark = (typeof MARKS)[number];

function MarkForm({
  room,
  lesson,
  save,
  ...frame
}: FormProps & { lesson: RoomLesson }) {
  const { classes, teaching } = useT();
  const t = teaching.mark;
  const first = lesson.status === "";
  const unit = currentUnit(room);
  const [status, setStatus] = useState<Mark | "">(
    MARKS.find((mark) => mark === lesson.status) ??
      (lesson.leaveAgreed ? "excused" : ""),
  );
  const [note, setNote] = useState(lesson.note);
  const [topic, setTopic] = useState(contentOf(room, lesson));
  const [remark, setRemark] = useState("");
  const [finished, setFinished] = useState(false);
  return (
    <FormModal
      {...frame}
      title={t.title(lesson.number)}
      description={<About room={room} lesson={lesson} />}
      submitLabel={first ? t.complete : t.save}
      onSubmit={() =>
        status &&
        save(
          {
            action: "mark",
            lesson: lesson.id,
            status,
            note,
            topic,
            remark,
            finished: finished && unit ? unit.id : null,
          },
          t.saved(lesson.number),
        )
      }
    >
      {lesson.report && (
        <p className={modal.notice}>
          <strong>{t.report}</strong> {lesson.report}
        </p>
      )}
      <Choices
        legend={t.result}
        name="status"
        options={MARKS.map(
          (mark) => [mark, classes.detail.status[mark]] as const,
        )}
        value={status}
        onChange={setStatus}
      />
      <div className={modal.wide}>
        <Field label={t.note}>
          <input
            type="text"
            maxLength={120}
            placeholder={t.optional}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        <Field label={t.topic} hint={t.topicHint}>
          <input
            type="text"
            maxLength={200}
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
        </Field>
      </div>
      {first && (
        <Field label={t.remark} hint={t.remarkHint}>
          <textarea
            maxLength={400}
            placeholder={t.optional}
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
          />
        </Field>
      )}
      {unit && (
        <Tick
          label={t.finished(unit.name)}
          checked={finished}
          onChange={setFinished}
        />
      )}
      {!first && <p className={modal.notice}>{t.changed}</p>}
    </FormModal>
  );
}

function LeaveForm({
  room,
  lesson,
  save,
  onMove,
  ...frame
}: FormProps & { lesson: RoomLesson; onMove: () => void }) {
  const t = useT().teaching.leave;
  const [answer, setAnswer] = useState<"agree" | "move">("agree");
  return (
    <FormModal
      {...frame}
      title={t.title(lesson.number)}
      description={<About room={room} lesson={lesson} />}
      submitLabel={answer === "move" ? t.next : t.send}
      onSubmit={() =>
        answer === "move"
          ? onMove()
          : save({ action: "agree", lesson: lesson.id }, t.saved(lesson.number))
      }
    >
      <p className={modal.notice}>
        <strong>{t.reason}</strong> {lesson.leave}
      </p>
      <Choices
        legend={t.answer}
        name="answer"
        options={[
          ["agree", t.agree],
          ["move", t.move],
        ]}
        value={answer}
        onChange={setAnswer}
      />
    </FormModal>
  );
}

/** Adds a lesson at the end, or one that makes up for a missed one. */
function AddForm({
  room,
  missed,
  save,
  ...frame
}: FormProps & { missed?: RoomLesson }) {
  const { makeup, add } = useT().teaching;
  const last = room.lessons.at(-1);
  const today = dayOf(room.readAt);
  const weekLater = last ? addDays(dayOf(last.at), 7) : "";
  const tomorrow = addDays(today, 1);
  const time = useTime(room, null, {
    day: missed
      ? addDays(today, 4)
      : weekLater > tomorrow
        ? weekLater
        : tomorrow,
    time: timeOf((missed ?? last)?.at ?? room.readAt),
  });
  const [plan, setPlan] = useState(missed ? contentOf(room, missed) : "");
  return (
    <FormModal
      {...frame}
      title={missed ? makeup.title(missed.number) : add.title}
      description={
        missed ? <About room={room} lesson={missed} /> : room.learner
      }
      submitLabel={missed ? makeup.save : add.save}
      disabled={!time.ready}
      onSubmit={() =>
        save(
          {
            action: "add",
            ...time.value,
            plan,
            makeupFor: missed?.id ?? null,
          },
          missed ? makeup.saved : add.saved,
        )
      }
    >
      <TimeFields
        room={room}
        state={time}
        dayLabel={missed ? makeup.day : add.day}
      />
      {missed && (
        <Field label={makeup.content}>
          <input
            type="text"
            required
            maxLength={120}
            value={plan}
            onChange={(event) => setPlan(event.target.value)}
          />
        </Field>
      )}
    </FormModal>
  );
}

function EditForm({
  room,
  lesson,
  move = false,
  save,
  ...frame
}: FormProps & { lesson: RoomLesson; move?: boolean }) {
  const { teaching, classes } = useT();
  const t = teaching.edit;
  const [change, setChange] = useState<"keep" | "move" | "cancel">(
    move ? "move" : "keep",
  );
  const [plan, setPlan] = useState(contentOf(room, lesson));
  const [why, setWhy] = useState("");
  const [asking, setAsking] = useState(false);
  const time = useTime(
    room,
    lesson.id,
    { day: dayOf(lesson.at), time: timeOf(lesson.at) },
    change === "move",
  );
  const same =
    lessonAt(time.value.day || "2027-01-01", time.value.time || "00:00") ===
    lesson.at;
  const id = lesson.id;

  function submit() {
    if (change === "keep") save({ action: "plan", lesson: id, plan }, t.saved);
    else if (change === "move")
      save({ action: "move", lesson: id, plan, why, ...time.value }, t.saved);
    else setAsking(true);
  }
  return (
    <FormModal
      {...frame}
      error={asking ? undefined : frame.error}
      title={t.title(lesson.number)}
      description={<About room={room} lesson={lesson} />}
      submitLabel={t.save}
      disabled={change === "move" && (!time.ready || same)}
      onSubmit={submit}
      confirm={
        asking && (
          <Confirm
            title={t.cancelTitle(lesson.number)}
            text={
              <>
                {room.learner} · {shortTime(lesson.at, classes)}
                <br />
                {t.cancelText}
              </>
            }
            backLabel={t.back}
            actionLabel={t.cancelAction}
            busy={frame.busy}
            error={frame.error}
            onBack={() => setAsking(false)}
            onConfirm={() =>
              save({ action: "cancel", lesson: id, plan, why }, t.cancelled)
            }
          />
        )
      }
    >
      <Field label={t.plan}>
        <input
          type="text"
          required
          maxLength={120}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
      </Field>
      <Choices
        legend={t.timetable}
        name="change"
        options={[
          ["keep", t.keep],
          ["move", t.move],
          ["cancel", t.cancel],
        ]}
        value={change}
        onChange={setChange}
      />
      {change === "move" && (
        <TimeFields room={room} state={time} dayLabel={t.day} />
      )}
      {change !== "keep" && (
        <Field label={t.why} hint={t.whyHint}>
          <input
            type="text"
            required
            maxLength={120}
            value={why}
            onChange={(event) => setWhy(event.target.value)}
          />
        </Field>
      )}
    </FormModal>
  );
}

/* ------------------------ syllabus and results ------------------------ */

function UnitForm({
  room,
  unit,
  save,
  ...frame
}: FormProps & { unit: RoomUnit | null }) {
  const {
    syllabus: t,
    edit: { back },
  } = useT().teaching;
  const count = room.lessons.length;
  const start = Math.min(count, (room.units.at(-1)?.to ?? 0) + 1);
  const [name, setName] = useState(unit?.name ?? "");
  const [goal, setGoal] = useState(unit?.goal ?? "");
  const [from, setFrom] = useState(String(unit?.from ?? start));
  const [to, setTo] = useState(String(unit?.to ?? Math.min(count, start + 3)));
  const [materials, setMaterials] = useState(
    (unit?.materials ?? []).join("\n"),
  );
  const [done, setDone] = useState(unit?.done ?? false);
  const [removing, setRemoving] = useState(false);
  const toRef = useRef<HTMLInputElement>(null);
  const materialsRef = useRef<HTMLTextAreaElement>(null);
  const lines = materials
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  function refuse(
    field: HTMLInputElement | HTMLTextAreaElement | null,
    message: string,
  ) {
    field?.setCustomValidity(message);
    field?.reportValidity();
  }
  function submit() {
    if (Number(to) < Number(from)) return refuse(toRef.current, t.wrongOrder);
    if (lines.length > MAX_MATERIALS)
      return refuse(materialsRef.current, t.tooMany(MAX_MATERIALS));
    save(
      {
        action: "unit",
        unit: unit?.id ?? null,
        name,
        goal,
        from: Number(from),
        to: Number(to),
        materials: lines,
        done,
      },
      t.saved,
    );
  }
  const max = Math.min(count, MAX_ALL_LESSONS);
  return (
    <FormModal
      {...frame}
      error={removing ? undefined : frame.error}
      title={unit ? t.editTitle : t.addTitle}
      submitLabel={t.save}
      extra={
        unit && (
          <button
            type="button"
            className={`${modal.button} ${modal.danger} ${styles.apart}`}
            data-extra
            disabled={frame.busy}
            onClick={() => setRemoving(true)}
          >
            {t.remove}
          </button>
        )
      }
      onSubmit={submit}
      confirm={
        unit &&
        removing && (
          <Confirm
            title={t.removeTitle}
            text={t.removeText(unit.name)}
            backLabel={back}
            actionLabel={t.removeAction}
            busy={frame.busy}
            error={frame.error}
            onBack={() => setRemoving(false)}
            onConfirm={() =>
              save({ action: "removeUnit", unit: unit.id }, t.removed)
            }
          />
        )
      }
    >
      <Field label={t.name}>
        <input
          type="text"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field label={t.goal} hint={t.goalHint}>
        <textarea
          required
          maxLength={200}
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
        />
      </Field>
      <div className={modal.two}>
        <Field label={t.from}>
          <input
            type="number"
            required
            min={1}
            max={max}
            value={from}
            onChange={(event) => {
              toRef.current?.setCustomValidity("");
              setFrom(event.target.value);
            }}
          />
        </Field>
        <Field label={t.to}>
          <input
            ref={toRef}
            type="number"
            required
            min={1}
            max={max}
            value={to}
            onChange={(event) => {
              event.target.setCustomValidity("");
              setTo(event.target.value);
            }}
          />
        </Field>
      </div>
      <Field label={t.materials} hint={t.materialsHint(MAX_MATERIALS)}>
        <textarea
          ref={materialsRef}
          value={materials}
          onChange={(event) => {
            event.target.setCustomValidity("");
            setMaterials(event.target.value);
          }}
        />
      </Field>
      {unit && <Tick label={t.finished} checked={done} onChange={setDone} />}
    </FormModal>
  );
}

function TestForm({
  room,
  test,
  save,
  ...frame
}: FormProps & { test: RoomTest | null }) {
  const t = useT().teaching.scores;
  const [name, setName] = useState(test?.name ?? "");
  const [day, setDay] = useState(test?.day ?? dayOf(room.readAt));
  const [scores, setScores] = useState(
    [0, 1, 2, 3].map((index) => String(test?.scores[index] ?? "")),
  );
  return (
    <FormModal
      {...frame}
      title={test ? t.editTitle : t.addTitle}
      description={room.learner}
      submitLabel={t.save}
      onSubmit={() =>
        save(
          {
            action: "test",
            test: test?.id ?? null,
            name,
            day,
            scores: scores.map(Number),
          },
          t.saved,
        )
      }
    >
      <div className={modal.wide}>
        <Field label={t.nameField}>
          <input
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field label={t.day}>
          <input
            type="date"
            required
            max={todayInVietnam(new Date(room.readAt))}
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </Field>
      </div>
      <div className={modal.four}>
        {t.skills.map((skill, index) => (
          <Field key={skill} label={skill}>
            <input
              type="number"
              inputMode="decimal"
              required
              min={0}
              max={room.scale}
              step={0.5}
              value={scores[index]}
              onChange={(event) =>
                setScores(
                  scores.map((score, i) =>
                    i === index ? event.target.value : score,
                  ),
                )
              }
            />
          </Field>
        ))}
      </div>
      <p className={modal.notice}>{t.hint(room.scale)}</p>
    </FormModal>
  );
}

function RemarkForm({ room, save, ...frame }: FormProps) {
  const t = useT().teaching.remarks;
  const [good, setGood] = useState("");
  const [improve, setImprove] = useState("");
  const [own, setOwn] = useState(false);
  return (
    <FormModal
      {...frame}
      title={t.add}
      description={room.learner}
      submitLabel={t.save}
      onSubmit={() =>
        save({ action: "remark", good, improve, private: own }, t.saved)
      }
    >
      <div className={modal.wide}>
        <Field label={t.good}>
          <textarea
            maxLength={400}
            value={good}
            onChange={(event) => setGood(event.target.value)}
          />
        </Field>
        <Field label={own ? t.note : t.improve}>
          <textarea
            required
            maxLength={400}
            value={improve}
            onChange={(event) => setImprove(event.target.value)}
          />
        </Field>
      </div>
      <Tick
        label={t.privateField}
        hint={t.privateHint}
        checked={own}
        onChange={setOwn}
      />
    </FormModal>
  );
}

function PlaceForm({ room, save, ...frame }: FormProps) {
  const t = useT().teaching.place;
  const online = room.format === "online";
  const [place, setPlace] = useState(room.place);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <FormModal
      {...frame}
      title={online ? t.title : t.titleAddress}
      description={room.learner}
      submitLabel={t.save}
      onSubmit={() => {
        if (online && place.trim() && !isWebLink(place.trim())) {
          ref.current?.setCustomValidity(t.invalid);
          ref.current?.reportValidity();
        } else save({ action: "place", place }, t.saved);
      }}
    >
      <Field label={online ? t.link : t.address} hint={t.hint}>
        <input
          ref={ref}
          type="text"
          inputMode={online ? "url" : undefined}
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
