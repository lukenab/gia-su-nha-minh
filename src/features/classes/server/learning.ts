/*
 * What a learner sees and does in their own classes. Every query starts from
 * the records of the signed-in account. A learner only asks: to be excused
 * from a lesson, or to have an attendance checked. The tutor decides, so
 * neither changes a lesson. Private remarks never leave here.
 */
import "server-only";
import type { PortalAccount } from "../../accounts/server/portal.ts";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { LearningInput } from "../validation.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { canAskLeave, canReport } from "../room.ts";
import { StudyClass, type LessonRow } from "./model.ts";
import { lessonsOf, roomOf, type RoomRow } from "./room.ts";

const fail = (status: number, error: string) =>
  ({ ok: false, status, error }) as const;
const NOT_FOUND = "Record not found.";
const STALE = "The class was changed elsewhere. Please check it again.";
const INVALID = "The submitted data is not valid.";

const isId = (value: string) => /^[a-f0-9]{24}$/i.test(value);

function ownFilter(account: PortalAccount) {
  if (account.role !== "learner") throw new Error("Not a learner account");
  return { request: { $in: account.records } };
}

type Row = RoomRow & { tutor: unknown; connection: unknown };

/** Every class of the learner: running ones first, then the newest. */
export async function listStudyClasses(account: PortalAccount) {
  const filter = ownFilter(account);
  await connectToDatabase();
  const rows = (await StudyClass.find(filter)
    .select("-history -createdBy -endReason")
    .sort({ open: -1, createdAt: -1, _id: -1 })
    .lean()) as unknown as Row[];
  return rows.map((row) => {
    // The learner needs no name for themselves.
    const room = roomOf(row, "");
    return {
      tutor: String(row.tutor),
      connection: String(row.connection),
      room: {
        ...room,
        remarks: room.remarks.filter((remark) => !remark.private),
      },
    };
  });
}

/** Sends one request to the tutor and returns the new version of the class. */
export async function askTutor(
  account: PortalAccount,
  id: string,
  { revision, input }: { revision: number; input: LearningInput },
): Promise<ServiceResult<{ revision: number }>> {
  const filter = { ...ownFilter(account), _id: id, open: true };
  if (!isId(id)) return fail(404, NOT_FOUND);
  await connectToDatabase();
  const row = (await StudyClass.findOne(filter)
    .select("lessons revision")
    .lean()) as unknown as { lessons: LessonRow[]; revision?: number } | null;
  if (!row) return fail(404, NOT_FOUND);
  if ((row.revision ?? 0) !== revision) return fail(409, STALE);
  const lesson = lessonsOf(row.lessons).find(
    ({ id: own }) => own === input.lesson,
  );
  if (!lesson) return fail(404, NOT_FOUND);
  const allowed =
    input.action === "leave"
      ? canAskLeave(lesson, Date.now())
      : canReport(lesson);
  if (!allowed) return fail(422, INVALID);
  const { matchedCount } = await StudyClass.updateOne(
    { ...filter, revision, "lessons._id": input.lesson },
    {
      $set: {
        [`lessons.$.${input.action}`]: input.text,
        ...(input.action === "leave" && { "lessons.$.leaveAgreed": false }),
      },
      $inc: { revision: 1 },
    },
  );
  return matchedCount
    ? { ok: true, data: { revision: revision + 1 } }
    : fail(409, STALE);
}
