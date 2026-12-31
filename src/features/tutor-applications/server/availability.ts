/*
 * Two things that change after a profile is approved: whether the tutor
 * takes new learners, and the times they can teach. The team changes the
 * first from the admin area; the tutor changes both from their own page.
 * Callers check who may do so.
 */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { hoursFilter } from "../../classes/server/hours-filter.ts";
import { wideSlots } from "../../classes/timetable.ts";
import { TutorApplication } from "./model.ts";

export const SCHEDULE_ENTRY = "Schedule updated";
const SCHEDULE_ENTRY_GAP = 10 * 60_000;

const entry = (from: string, to: string, by: string, note: string) => ({
  statusHistory: { from, to, at: new Date(), by, note },
});

/** Both return false when the page showed an older value. */
export async function saveAccepting(
  id: string,
  input: { accepting: boolean; expected: boolean | null },
  by: string,
  filter: Record<string, unknown> = {},
) {
  await connectToDatabase();
  const { accepting, expected } = input;
  const result = await TutorApplication.updateOne(
    {
      ...filter,
      _id: id,
      acceptingStudents: expected === null ? { $exists: false } : expected,
    },
    {
      $set: {
        acceptingStudents: accepting,
        availabilityUpdatedAt: new Date(),
        availabilityUpdatedBy: by,
      },
      $push: entry(
        expected === null
          ? "Availability not confirmed"
          : expected
            ? "Taking learners"
            : "Paused",
        accepting ? "Taking learners" : "Paused",
        by,
        "Availability updated",
      ),
    },
  );
  return result.matchedCount > 0;
}

/** Saves the exact hours, and the wider slots the team searches by. */
export async function saveSchedule(
  id: string,
  input: { hours: string[]; expected: string[] },
  by: string,
  filter: Record<string, unknown> = {},
) {
  await connectToDatabase();
  const match = { ...filter, _id: id, ...hoursFilter(input.expected) };
  const tutor = await TutorApplication.findOne(match)
    .select("statusHistory")
    .lean();
  if (!tutor) return false;
  // A few changes in a row make one entry.
  const last = tutor.statusHistory?.at(-1);
  const recent =
    last?.to === SCHEDULE_ENTRY &&
    last.by === by &&
    Date.now() - new Date(last.at).getTime() < SCHEDULE_ENTRY_GAP;
  const result = await TutorApplication.updateOne(match, {
    $set: {
      freeHours: input.hours,
      availabilitySlots: wideSlots(input.hours),
      availabilityUpdatedAt: new Date(),
      availabilityUpdatedBy: by,
    },
    ...(!recent && { $push: entry("Schedule", SCHEDULE_ENTRY, by, "") }),
  });
  return result.matchedCount > 0;
}
