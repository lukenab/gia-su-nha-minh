/*
 * Who is busy when. A person may have several records (a learner who comes
 * back sends another request), so lessons are looked up for all of them.
 */
import "server-only";
import type { BusyLesson } from "../timetable.ts";

import { Account } from "../../accounts/server/model.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { StudyClass, type LessonRow } from "./model.ts";

/** Every request or application of the person this record belongs to. */
export async function recordsOfPerson(id: string): Promise<string[]> {
  const account = await Account.findOne({ records: id })
    .select("records")
    .lean();
  return account ? account.records.map(String) : [id];
}

/** Names by record id, for the requests or applications given. */
export async function namesOf(
  model: typeof LearnerRequest | typeof TutorApplication,
  ids: readonly unknown[],
) {
  const rows = await (model as typeof LearnerRequest)
    .find({ _id: { $in: ids } })
    .select("fullName")
    .lean();
  return new Map(rows.map((row) => [String(row._id), String(row.fullName)]));
}

/** The weekly free hours of one person, from their newest record with any. */
export async function personHours(
  model: typeof LearnerRequest | typeof TutorApplication,
  records: readonly string[],
): Promise<string[]> {
  const row = await (model as typeof LearnerRequest)
    .findOne({ _id: { $in: records }, "freeHours.0": { $exists: true } })
    .select("freeHours")
    .sort({ createdAt: -1 })
    .lean();
  return row?.freeHours ?? [];
}

/** Coming lessons of the tutor or the learner, in order of time. */
export async function busyLessons(
  people: { tutor: readonly string[]; learner: readonly string[] },
  /** A class to leave out, by id. */
  except?: string,
): Promise<BusyLesson[]> {
  const now = Date.now();
  const classes = await StudyClass.find({
    open: true,
    ...(except && { _id: { $ne: except } }),
    $or: [
      { tutor: { $in: people.tutor } },
      { request: { $in: people.learner } },
    ],
  })
    .select("tutor request format minutes lessons.at lessons.status")
    .lean();
  const [tutors, learners] = await Promise.all([
    namesOf(
      TutorApplication,
      classes.map((item) => item.tutor),
    ),
    namesOf(
      LearnerRequest,
      classes.map((item) => item.request),
    ),
  ]);
  return classes
    .flatMap((item) =>
      (item.lessons as LessonRow[])
        .filter(
          (lesson) =>
            lesson.status === "" &&
            lesson.at.getTime() + item.minutes * 60_000 > now,
        )
        .map((lesson) => ({
          at: lesson.at.getTime(),
          minutes: item.minutes,
          online: item.format === "online",
          tutor: people.tutor.includes(String(item.tutor)),
          learner: people.learner.includes(String(item.request)),
          tutorName: tutors.get(String(item.tutor)) ?? "—",
          learnerName: learners.get(String(item.request)) ?? "—",
        })),
    )
    .sort((a, b) => a.at - b.at);
}
