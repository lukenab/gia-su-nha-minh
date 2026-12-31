/*
 * The free hours a learner or tutor chose on their own page. Classes that
 * are already open keep their timetable whatever is chosen here.
 */
import "server-only";
import type { PortalAccount } from "../../accounts/server/portal.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { saveSchedule } from "../../tutor-applications/server/availability.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { usedHours } from "../timetable.ts";
import { busyLessons } from "./busy.ts";
import { hoursFilter } from "./hours-filter.ts";

/** False when the hours changed elsewhere, or may not be changed. */
export async function saveOwnHours(
  account: PortalAccount,
  input: { hours: string[]; expected: string[] },
) {
  await connectToDatabase();
  if (account.role === "learner") {
    const newest = await LearnerRequest.findOneAndUpdate(
      { _id: { $in: account.records }, ...hoursFilter(input.expected) },
      { $set: { freeHours: input.hours } },
      { sort: { createdAt: -1 } },
    )
      .select("_id")
      .lean();
    if (!newest) return false;
    // One person has one week, whichever request a class comes from.
    await LearnerRequest.updateMany(
      { _id: { $in: account.records } },
      { $set: { freeHours: input.hours } },
    );
    return true;
  }
  const tutor = await TutorApplication.findOne({
    _id: { $in: account.records },
  })
    .select("fullName")
    .sort({ createdAt: -1 })
    .lean();
  if (!tutor) return false;
  return saveSchedule(String(tutor._id), input, tutor.fullName, {
    status: "ELIGIBLE",
  });
}

/** Hours in which the tutor already has lessons. */
export async function tutorUsedHours(records: readonly string[]) {
  return usedHours(await busyLessons({ tutor: records, learner: [] }));
}
