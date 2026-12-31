/*
 * Classes, as the team sees and opens them. A class is opened only from a
 * connection whose fee is recorded, and only with a timetable in which both
 * people are free; the form's own check is never trusted.
 */
import "server-only";
import type { z } from "zod";

import type { ServiceResult } from "../../admin/server/service.ts";
import type {
  createClassSchema,
  endClassSchema,
  timetableSchema,
} from "../validation.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { clampPage, paged } from "../../admin/server/queries.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import {
  attendanceRate,
  classWarnings,
  heldLessons,
  plannedCount,
  type LessonStatus,
} from "../progress.ts";
import {
  findClash,
  lessonSeries,
  skippedHolidays,
  suggestTimetables,
  type Clash,
  type Slot,
} from "../timetable.ts";
import { busyLessons, namesOf, personHours, recordsOfPerson } from "./busy.ts";
import { upcomingHolidays } from "./holidays.ts";
import { StudyClass, type LessonRow } from "./model.ts";
import { statesOf } from "./status.ts";

const fail = (status: number, error: string) =>
  ({ ok: false, status, error }) as const;
const NOT_FOUND = "Record not found.";
const CLASH = "The timetable clashes with another class.";
const HAS_CLASS = "This connection already has an open class.";
const UNPAID = "A class can only be opened after the fee is recorded.";

/** A connection that may get a class. */
const payable = {
  paymentStatus: "PAID",
  confirmedAt: { $ne: null },
  status: { $in: ["CONFIRMED", "STARTED"] },
};

type Pair = NonNullable<Awaited<ReturnType<typeof loadPair>>>;

async function loadPair(connectionId: string) {
  const connection = await Connection.findOne({
    _id: connectionId,
    ...payable,
  })
    .select("request tutor operationsRevision")
    .lean();
  if (!connection) return null;
  const [learnerRecords, tutorRecords] = await Promise.all([
    recordsOfPerson(String(connection.request)),
    recordsOfPerson(String(connection.tutor)),
  ]);
  const [request, tutor, busy, holidays] = await Promise.all([
    LearnerRequest.findById(connection.request).select("fullName goal").lean(),
    TutorApplication.findById(connection.tutor).select("fullName").lean(),
    busyLessons({ tutor: tutorRecords, learner: learnerRecords }),
    upcomingHolidays(),
  ]);
  if (!request || !tutor) return null;
  return {
    connection,
    request,
    tutor,
    busy,
    holidays,
    records: { tutor: tutorRecords, learner: learnerRecords },
  };
}

/* ----------------------------- timetable ----------------------------- */

/** Dates only: the form shows the range, never every lesson. */
const rangeOf = (lessons: readonly number[]) => ({
  first: lessons[0]!,
  last: lessons.at(-1)!,
});

export type TimetableAnswer = {
  learnerName: string;
  tutorName: string;
  learnerReady: boolean;
  tutorReady: boolean;
  suggestions: {
    slots: Slot[];
    first: number;
    last: number;
    skipped: string[];
  }[];
  excluded: ReturnType<typeof suggestTimetables>["excluded"];
  /** For times picked by hand; null when suggestions were asked for. */
  manual: {
    first: number;
    last: number;
    skipped: string[];
    clashes: number;
    clash: Clash | null;
  } | null;
};

const checkSeries = (
  pair: Pair,
  lessons: readonly number[],
  input: { minutes: number; format: string },
) =>
  lessons
    .map((at) =>
      findClash(pair.busy, at, input.minutes, input.format === "online"),
    )
    .filter((clash) => clash !== null);

export async function previewTimetable(
  input: z.infer<typeof timetableSchema>,
  actor: AdminActor,
): Promise<ServiceResult<TimetableAnswer>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const pair = await loadPair(input.connection);
  if (!pair) return fail(422, UNPAID);
  const { request, tutor, busy, holidays } = pair;
  const [learnerHours, tutorHours] = await Promise.all([
    personHours(LearnerRequest, pair.records.learner),
    personHours(TutorApplication, pair.records.tutor),
  ]);
  const answer: TimetableAnswer = {
    learnerName: request.fullName,
    tutorName: tutor.fullName,
    learnerReady: learnerHours.length > 0,
    tutorReady: tutorHours.length > 0,
    suggestions: [],
    excluded: [],
    manual: null,
  };
  if (input.slots) {
    const lessons = lessonSeries(
      input.slots,
      input.count,
      input.from,
      holidays,
    );
    if (lessons.length < input.count) return fail(422, NOT_FOUND);
    const clashes = checkSeries(pair, lessons, input);
    answer.manual = {
      ...rangeOf(lessons),
      skipped: skippedHolidays(lessons, holidays),
      clashes: clashes.length,
      clash: clashes[0] ?? null,
    };
  } else if (answer.learnerReady && answer.tutorReady) {
    const { suggestions, excluded } = suggestTimetables({
      ...input,
      online: input.format === "online",
      learnerHours,
      tutorHours,
      busy,
      holidays,
    });
    answer.excluded = excluded;
    answer.suggestions = suggestions.map(({ slots, lessons }) => ({
      slots,
      ...rangeOf(lessons),
      skipped: skippedHolidays(lessons, holidays),
    }));
  }
  return { ok: true, data: answer };
}

export async function createClass(
  input: z.infer<typeof createClassSchema>,
  actor: AdminActor,
): Promise<ServiceResult<{ id: string }>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const pair = await loadPair(input.connection);
  if (!pair) return fail(422, UNPAID);
  const { connection, request, holidays } = pair;
  if (await StudyClass.exists({ connection: connection._id, open: true }))
    return fail(409, HAS_CLASS);
  const lessons = lessonSeries(input.slots, input.count, input.from, holidays);
  if (lessons.length < input.count) return fail(422, NOT_FOUND);
  if (checkSeries(pair, lessons, input).length) return fail(409, CLASH);

  const now = new Date();
  let id: string;
  try {
    const saved = await StudyClass.create({
      connection: connection._id,
      request: connection.request,
      tutor: connection.tutor,
      goal: request.goal,
      target: input.target,
      format: input.format,
      place: input.place,
      minutes: input.minutes,
      slots: input.slots,
      scale: request.goal === "ielts" ? 9 : 10,
      lessons: lessons.map((at) => ({ at: new Date(at) })),
      createdBy: actor.operator,
      history: [{ action: "opened", at: now, by: actor.operator }],
    });
    id = String(saved._id);
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      return fail(409, HAS_CLASS);
    throw error;
  }

  // Someone may have opened another class, or undone the payment, since the
  // checks above. Look again now that this class is visible to them too, and
  // take it back if so. Two people at once may both have to try again, but
  // two clashing classes never stay.
  const [busy, paid] = await Promise.all([
    busyLessons(pair.records, id),
    Connection.updateOne(
      {
        _id: connection._id,
        ...payable,
        operationsRevision: connection.operationsRevision ?? {
          $exists: false,
        },
      },
      { $inc: { operationsRevision: 1 } },
    ),
  ]);
  const clash = checkSeries({ ...pair, busy }, lessons, input).length > 0;
  if (clash || !paid.matchedCount) {
    await StudyClass.deleteOne({ _id: id });
    return clash
      ? fail(409, CLASH)
      : fail(409, "The connection was changed elsewhere. Please try again.");
  }
  return { ok: true, data: { id } };
}

export async function endClass(
  id: string,
  input: z.infer<typeof endClassSchema>,
  actor: AdminActor,
): Promise<ServiceResult<object>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const now = new Date();
  const { matchedCount } = await StudyClass.updateOne(
    { _id: id, open: true, revision: input.revision },
    {
      $set: { open: false, endedAt: now, endReason: input.reason },
      $inc: { revision: 1 },
      $push: {
        history: {
          action: "ended",
          at: now,
          by: actor.operator,
          note: input.reason,
        },
      },
    },
  );
  if (matchedCount) return { ok: true, data: {} };
  return (await StudyClass.exists({ _id: id }))
    ? fail(409, "The class was changed elsewhere. Please check it again.")
    : fail(404, NOT_FOUND);
}

/* ------------------------------- pages ------------------------------- */

/** Paid connections that can get a class, oldest payment first. */
export async function listWaitingPairs(
  actor: AdminActor,
  /** Also this one, although it had a class that has ended. */
  again?: string,
) {
  assertAdminActor(actor);
  await connectToDatabase();
  const withClass = await StudyClass.distinct(
    "connection",
    again ? { $or: [{ open: true }, { connection: { $ne: again } }] } : {},
  );
  const connections = await Connection.find({
    ...payable,
    _id: { $nin: withClass, ...(again && { $eq: again }) },
  })
    .select("request tutor paidAt")
    .sort({ paidAt: 1, _id: 1 })
    .lean();
  const [requests, tutors] = await Promise.all([
    LearnerRequest.find({ _id: { $in: connections.map((c) => c.request) } })
      .select("fullName goal format")
      .lean(),
    TutorApplication.find({ _id: { $in: connections.map((c) => c.tutor) } })
      .select("fullName")
      .lean(),
  ]);
  const ready = async (
    model: typeof LearnerRequest | typeof TutorApplication,
    id: unknown,
  ) => (await personHours(model, await recordsOfPerson(String(id)))).length > 0;
  const pairs = connections.map(async (connection) => {
    const request = requests.find((r) => r._id.equals(connection.request));
    const tutor = tutors.find((t) => t._id.equals(connection.tutor));
    if (!request || !tutor) return null;
    const [learnerReady, tutorReady] = await Promise.all([
      ready(LearnerRequest, request._id),
      ready(TutorApplication, tutor._id),
    ]);
    return {
      id: String(connection._id),
      learnerName: String(request.fullName),
      tutorName: String(tutor.fullName),
      goal: String(request.goal),
      format: request.format === "in_person" ? "in_person" : "online",
      learnerReady,
      tutorReady,
    } as const;
  });
  return (await Promise.all(pairs)).filter((pair) => pair !== null);
}
export type WaitingPair = Awaited<ReturnType<typeof listWaitingPairs>>[number];

export async function listClasses(
  actor: AdminActor,
  params: { page: number; size: number },
) {
  assertAdminActor(actor);
  await connectToDatabase();
  const total = await StudyClass.countDocuments();
  const page = clampPage(params.page, total, params.size);
  const rows = await StudyClass.find()
    .select("request tutor goal minutes slots open lessons.at lessons.status")
    .sort({ open: -1, createdAt: -1, _id: -1 })
    .skip((page - 1) * params.size)
    .limit(params.size)
    .lean();
  const [learners, tutors] = await Promise.all([
    namesOf(
      LearnerRequest,
      rows.map((row) => row.request),
    ),
    namesOf(
      TutorApplication,
      rows.map((row) => row.tutor),
    ),
  ]);
  const now = Date.now();
  const items = rows.map((row) => {
    const lessons = statesOf(row.lessons);
    return {
      id: String(row._id),
      learnerName: learners.get(String(row.request)) ?? "—",
      tutorName: tutors.get(String(row.tutor)) ?? "—",
      goal: row.goal,
      slots: row.slots as Slot[],
      minutes: row.minutes,
      open: row.open,
      held: heldLessons(lessons).length,
      planned: plannedCount(lessons),
      attendance: attendanceRate(lessons),
      warnings: row.open ? classWarnings(lessons, row.minutes, now) : [],
    };
  });
  return paged(items, total, page, params.size);
}

export async function getClass(actor: AdminActor, id: string) {
  assertAdminActor(actor);
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectToDatabase();
  const row = await StudyClass.findById(id).lean();
  if (!row) return null;
  const [request, tutor] = await Promise.all([
    LearnerRequest.findById(row.request)
      .select("fullName phone email currentLevel")
      .lean(),
    TutorApplication.findById(row.tutor).select("fullName phone email").lean(),
  ]);
  const person = (
    of: { fullName: string; phone?: string; email?: string } | null,
  ) => ({
    name: of?.fullName ?? "—",
    phone: of?.phone ?? "",
    email: of?.email ?? "",
  });
  return {
    id,
    /** When this was read, to tell past lessons from coming ones. */
    readAt: Date.now(),
    connection: String(row.connection),
    request: String(row.request),
    tutorId: String(row.tutor),
    learner: person(request),
    tutor: person(tutor),
    level: request?.currentLevel ?? "",
    goal: row.goal,
    target: row.target,
    format: row.format,
    place: row.place ?? "",
    minutes: row.minutes,
    slots: row.slots as Slot[],
    open: row.open,
    endedAt: row.endedAt ? new Date(row.endedAt) : null,
    endReason: row.endReason ?? "",
    revision: row.revision ?? 0,
    createdAt: row.createdAt,
    createdBy: row.createdBy,
    history: (
      (row.history ?? []) as {
        action: "opened" | "ended";
        at: Date;
        by: string;
        note?: string;
      }[]
    ).map((entry) => ({
      action: entry.action,
      at: entry.at,
      by: entry.by,
      note: entry.note ?? "",
    })),
    lessons: [...(row.lessons as LessonRow[])]
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .map((lesson, index) => ({
        id: String(lesson._id),
        number: index + 1,
        at: lesson.at.getTime(),
        status: (lesson.status ?? "") as LessonStatus,
        topic: lesson.topic ?? "",
      })),
  };
}
