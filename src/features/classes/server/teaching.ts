/*
 * What a tutor sees and does in their own classes. Every query starts from
 * the records of the signed-in account, and an ended class only answers
 * reads. Moving or adding a lesson never lets two lessons clash; the tutor is
 * told that the learner is busy, never with whom.
 */
import "server-only";
import mongoose from "mongoose";

import type { PortalAccount } from "../../accounts/server/portal.ts";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { TeachingInput } from "../validation.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { waitsForAnswer, type RoomLesson } from "../room.ts";
import {
  addDays,
  dayOf,
  findClash,
  holidayOn,
  lessonAt,
  nearestTimes,
  type BusyLesson,
  type Clash,
} from "../timetable.ts";
import {
  MAX_ALL_LESSONS,
  MAX_REMARKS,
  MAX_TESTS,
  MAX_UNITS,
  isWebLink,
} from "../validation.ts";
import { busyLessons, namesOf, personHours, recordsOfPerson } from "./busy.ts";
import { upcomingHolidays } from "./holidays.ts";
import { StudyClass, type LessonRow } from "./model.ts";
import { lessonsOf, roomOf, type RoomRow } from "./room.ts";

const fail = (status: number, error: string) =>
  ({ ok: false, status, error }) as const;
const NOT_FOUND = "Record not found.";
const STALE = "The class was changed elsewhere. Please check it again.";
const CLASH = "This time clashes with another lesson.";
const PAST = "Choose a time after now.";
const LIMIT = "The class cannot hold more entries of this kind.";
const INVALID = "The submitted data is not valid.";
/** A lesson can be planned this far ahead. */
const MAX_DAYS_AHEAD = 366;

const isId = (value: string) => /^[a-f0-9]{24}$/i.test(value);

function ownFilter(account: PortalAccount) {
  if (account.role !== "tutor") throw new Error("Not a tutor account");
  return { tutor: { $in: account.records } };
}

/* ------------------------------- pages ------------------------------- */

/** Every class of the tutor: running ones first, then the newest. */
export async function listOwnClasses(account: PortalAccount) {
  const filter = ownFilter(account);
  await connectToDatabase();
  const rows = (await StudyClass.find(filter)
    .select("-history -createdBy")
    .sort({ open: -1, createdAt: -1, _id: -1 })
    .lean()) as unknown as (RoomRow & { request: unknown })[];
  const learners = await namesOf(
    LearnerRequest,
    rows.map((row) => row.request),
  );
  return rows.map((row) =>
    roomOf(row, learners.get(String(row.request)) ?? "—"),
  );
}

/** One class with its learner; contact details only while the fee is paid. */
export async function getOwnClass(account: PortalAccount, id: string) {
  const filter = ownFilter(account);
  if (!isId(id)) return null;
  await connectToDatabase();
  const row = (await StudyClass.findOne({ ...filter, _id: id })
    .select("-history -createdBy")
    .lean()) as unknown as
    | (RoomRow & { request: unknown; connection: unknown })
    | null;
  if (!row) return null;
  const [request, connection] = await Promise.all([
    LearnerRequest.findById(row.request)
      .select("fullName phone email currentLevel concerns")
      .lean(),
    Connection.findById(row.connection)
      .select("status paymentStatus confirmedAt")
      .lean(),
  ]);
  const paid =
    connection?.paymentStatus === "PAID" &&
    connection.confirmedAt != null &&
    ["CONFIRMED", "STARTED"].includes(String(connection.status));
  return {
    room: roomOf(row, request?.fullName ?? "—"),
    learner: {
      level: request?.currentLevel ?? "",
      concerns: [...(request?.concerns ?? [])],
      contact:
        paid && request
          ? { phone: request.phone ?? "", email: request.email ?? "" }
          : null,
    },
  };
}
export type OwnClass = NonNullable<Awaited<ReturnType<typeof getOwnClass>>>;

/* ------------------------------- times ------------------------------- */

type Row = RoomRow & {
  tutor: unknown;
  request: unknown;
  lessons: LessonRow[];
};

const findOwnOpen = async (account: PortalAccount, id: string) =>
  isId(id)
    ? ((await StudyClass.findOne({
        ...ownFilter(account),
        _id: id,
        open: true,
      }).lean()) as unknown as Row | null)
    : null;

/** Everything planned for both people except the lesson that moves. */
async function busyAround(
  account: PortalAccount,
  row: Row,
  learnerRecords: readonly string[],
  except: string | null,
): Promise<BusyLesson[]> {
  const others = await busyLessons(
    { tutor: account.records, learner: learnerRecords },
    String(row._id),
  );
  const own = row.lessons
    .filter((lesson) => !lesson.status && String(lesson._id) !== except)
    .map((lesson) => ({
      at: lesson.at.getTime(),
      minutes: row.minutes,
      online: row.format === "online",
      tutor: true,
      learner: true,
      tutorName: "",
      learnerName: "",
    }));
  return [...own, ...others];
}

export type TimeAnswer = {
  clash:
    | {
        own: true;
        learner: string;
        at: number;
        minutes: number;
        travel: boolean;
      }
    | { own: false; travel: boolean }
    | null;
  holiday: string | null;
  near: number[];
};

const clashForTutor = (
  { lesson, side, travel }: Clash,
  learner: string,
): TimeAnswer["clash"] =>
  side === "tutor"
    ? {
        own: true,
        learner: lesson.learnerName || learner,
        at: lesson.at,
        minutes: lesson.minutes,
        travel,
      }
    : { own: false, travel };

/** Says whether a time is free, and which free times are close to it. */
export async function checkTime(
  account: PortalAccount,
  id: string,
  input: { lesson: string | null; day: string; time: string },
): Promise<ServiceResult<TimeAnswer>> {
  await connectToDatabase();
  const row = await findOwnOpen(account, id);
  if (!row) return fail(404, NOT_FOUND);
  const learnerRecords = await recordsOfPerson(String(row.request));
  const at = lessonAt(input.day, input.time);
  const online = row.format === "online";
  const [busy, holidays] = await Promise.all([
    busyAround(account, row, learnerRecords, input.lesson),
    upcomingHolidays(),
  ]);
  const clash = findClash(busy, at, row.minutes, online);
  const holiday = holidayOn(input.day, holidays)?.name ?? null;
  if (!clash) return { ok: true, data: { clash: null, holiday, near: [] } };
  const [tutorHours, learnerHours, names] = await Promise.all([
    personHours(TutorApplication, account.records),
    personHours(LearnerRequest, learnerRecords),
    namesOf(LearnerRequest, [row.request]),
  ]);
  return {
    ok: true,
    data: {
      clash: clashForTutor(clash, names.get(String(row.request)) ?? "—"),
      holiday,
      near: nearestTimes({
        busy,
        tutorHours,
        learnerHours,
        holidays,
        minutes: row.minutes,
        online,
        wanted: at,
        now: Date.now(),
      }),
    },
  };
}

/* ------------------------------ changes ------------------------------ */

type Lesson = RoomLesson & { row: LessonRow };
type Change = {
  /** The new value of the one list that changes. */
  set: Partial<Record<"lessons" | "units" | "tests" | "remarks", unknown[]>> & {
    place?: string;
  };
  /** A lesson at a new time, checked against everybody's lessons. */
  timed?: { id: string; before: LessonRow | null };
};
type Failure = ReturnType<typeof fail>;

const at = (input: { day: string; time: string }) =>
  lessonAt(input.day, input.time);
const reachable = (time: number, now: number) =>
  time > now && dayOf(time) <= addDays(dayOf(now), MAX_DAYS_AHEAD);

/** The changed part of the class, or why the change is not allowed. */
function apply(row: Row, input: TeachingInput): Change | Failure {
  const now = Date.now();
  const lessons: Lesson[] = lessonsOf(row.lessons).map((lesson) => ({
    ...lesson,
    row: row.lessons.find((item) => String(item._id) === lesson.id)!,
  }));
  const find = (id: string) => lessons.find((lesson) => lesson.id === id);
  const replace = (id: string, change: Partial<LessonRow>) =>
    row.lessons.map((lesson) =>
      String(lesson._id) === id ? { ...lesson, ...change } : lesson,
    );
  type Entry = Record<string, unknown> & { _id: unknown };
  const units = (row.units ?? []) as Entry[];
  const tests = (row.tests ?? []) as Entry[];
  const remarks = (row.remarks ?? []) as Entry[];
  const newId = () => new mongoose.Types.ObjectId();
  const isEntry = (id: string) => (entry: Entry) => String(entry._id) === id;

  switch (input.action) {
    case "mark": {
      const lesson = find(input.lesson);
      if (!lesson) return fail(404, NOT_FOUND);
      if (
        lesson.status === "cancelled" ||
        (lesson.status === "" && lesson.at > now)
      )
        return fail(422, INVALID);
      const { status, note, topic } = input;
      return {
        set: {
          // Saving also answers the learner's report.
          lessons: replace(lesson.id, { status, note, topic, report: "" }),
          ...(input.finished && {
            units: units.map((unit) =>
              isEntry(input.finished!)(unit) ? { ...unit, done: true } : unit,
            ),
          }),
          ...(input.remark &&
            remarks.length < MAX_REMARKS && {
              remarks: [
                ...remarks,
                {
                  _id: newId(),
                  at: new Date(now),
                  good: "",
                  improve: input.remark,
                  private: false,
                },
              ],
            }),
        },
      };
    }
    case "agree": {
      const lesson = find(input.lesson);
      if (!lesson) return fail(404, NOT_FOUND);
      if (!waitsForAnswer(lesson, now)) return fail(422, INVALID);
      return { set: { lessons: replace(lesson.id, { leaveAgreed: true }) } };
    }
    case "plan":
    case "move":
    case "cancel": {
      const lesson = find(input.lesson);
      if (!lesson) return fail(404, NOT_FOUND);
      // Also after its time: a lesson that never took place is moved or
      // cancelled instead of marked.
      if (lesson.status !== "") return fail(422, INVALID);
      const { plan } = input;
      if (input.action === "plan")
        return { set: { lessons: replace(lesson.id, { plan }) } };
      const answered = { plan, why: input.why, leave: "", leaveAgreed: false };
      if (input.action === "cancel")
        return {
          set: {
            lessons: replace(lesson.id, { ...answered, status: "cancelled" }),
          },
        };
      const next = at(input);
      if (!reachable(next, now)) return fail(422, PAST);
      return {
        set: {
          lessons: replace(lesson.id, {
            ...answered,
            at: new Date(next),
            movedFrom: new Date(lesson.at),
          }),
        },
        timed: { id: lesson.id, before: lesson.row },
      };
    }
    case "add": {
      const next = at(input);
      if (!reachable(next, now)) return fail(422, PAST);
      if (lessons.length >= MAX_ALL_LESSONS) return fail(422, LIMIT);
      const missed = input.makeupFor ? find(input.makeupFor) : undefined;
      if (
        input.makeupFor &&
        missed?.status !== "excused" &&
        missed?.status !== "absent"
      )
        return fail(422, INVALID);
      const _id = newId();
      return {
        set: {
          lessons: [
            ...row.lessons,
            {
              _id,
              at: new Date(next),
              status: "",
              plan: input.plan,
              makeupFor: missed ? new Date(missed.at) : null,
            },
          ],
        },
        timed: { id: String(_id), before: null },
      };
    }
    case "unit": {
      const { unit: id, name, goal, from, to, materials, done } = input;
      if (to > lessons.length) return fail(422, INVALID);
      const value = { name, goal, from, to, materials, done };
      if (!id) {
        if (units.length >= MAX_UNITS) return fail(422, LIMIT);
        return { set: { units: [...units, { _id: newId(), ...value }] } };
      }
      if (!units.some(isEntry(id))) return fail(404, NOT_FOUND);
      return {
        set: {
          units: units.map((unit) =>
            isEntry(id)(unit) ? { ...unit, ...value } : unit,
          ),
        },
      };
    }
    case "removeUnit":
      return {
        set: { units: units.filter((unit) => !isEntry(input.unit)(unit)) },
      };
    case "shiftUnit": {
      const index = units.findIndex(isEntry(input.unit));
      const other = index + input.by;
      if (index < 0 || !units[other]) return fail(422, INVALID);
      const next = [...units];
      [next[index], next[other]] = [next[other]!, next[index]!];
      return { set: { units: next } };
    }
    case "test": {
      const { test: id, name, day, scores } = input;
      if (scores.some((score) => score > row.scale)) return fail(422, INVALID);
      const value = { name, day, scores };
      if (!id) {
        if (tests.length >= MAX_TESTS) return fail(422, LIMIT);
        return { set: { tests: [...tests, { _id: newId(), ...value }] } };
      }
      if (!tests.some(isEntry(id))) return fail(404, NOT_FOUND);
      return {
        set: {
          tests: tests.map((entry) =>
            isEntry(id)(entry) ? { ...entry, ...value } : entry,
          ),
        },
      };
    }
    case "remark": {
      if (remarks.length >= MAX_REMARKS) return fail(422, LIMIT);
      const { good, improve } = input;
      const entry = { _id: newId(), at: new Date(now), good, improve };
      return {
        set: { remarks: [...remarks, { ...entry, private: input.private }] },
      };
    }
    case "place":
      return row.format === "online" && input.place && !isWebLink(input.place)
        ? fail(422, INVALID)
        : { set: { place: input.place } };
  }
}

/** Saves one change of the tutor and returns the new version of the class. */
export async function teach(
  account: PortalAccount,
  id: string,
  { revision, input }: { revision: number; input: TeachingInput },
): Promise<ServiceResult<{ revision: number }>> {
  await connectToDatabase();
  const row = await findOwnOpen(account, id);
  if (!row) return fail(404, NOT_FOUND);
  if ((row.revision ?? 0) !== revision) return fail(409, STALE);
  const change = apply(row, input);
  if ("ok" in change) return change;

  const { timed } = change;
  const learnerRecords = timed
    ? await recordsOfPerson(String(row.request))
    : [];
  const changed = { ...row, lessons: change.set.lessons as LessonRow[] };
  const clashes = async () => {
    if (!timed) return false;
    const lesson = changed.lessons.find((l) => String(l._id) === timed.id)!;
    return Boolean(
      findClash(
        await busyAround(account, changed, learnerRecords, timed.id),
        lesson.at.getTime(),
        row.minutes,
        row.format === "online",
      ),
    );
  };
  if (await clashes()) return fail(409, CLASH);

  const { matchedCount } = await StudyClass.updateOne(
    { ...ownFilter(account), _id: id, open: true, revision },
    { $set: change.set, $inc: { revision: 1 } },
  );
  if (!matchedCount) return fail(409, STALE);

  // Another class may have taken this time since the check above. This lesson
  // is now visible to whoever saves it, so look again and take it back.
  if (timed && (await clashes())) {
    const { _id, ...before } = timed.before ?? { _id: timed.id };
    await StudyClass.updateOne(
      { _id: id },
      timed.before
        ? {
            $set: Object.fromEntries(
              Object.entries(before).map(([key, value]) => [
                `lessons.$[moved].${key}`,
                value,
              ]),
            ),
            $inc: { revision: 1 },
          }
        : { $pull: { lessons: { _id } }, $inc: { revision: 1 } },
      timed.before ? { arrayFilters: [{ "moved._id": _id }] } : {},
    );
    return fail(409, CLASH);
  }
  return { ok: true, data: { revision: revision + 1 } };
}
