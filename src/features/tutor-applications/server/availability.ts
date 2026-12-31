/*
 * What changes after a profile is approved: whether the tutor takes new
 * learners, the times they can teach, and how they introduce themselves. The
 * team changes the first from the admin area; the tutor changes all of them
 * from their own page.
 * Callers check who may do so.
 */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { hoursFilter } from "../../classes/server/hours-filter.ts";
import { wideSlots } from "../../classes/timetable.ts";
import { TutorApplication } from "./model.ts";

export const SCHEDULE_ENTRY = "Schedule updated";
export const PROFILE_ENTRY = "Profile updated";
export const DECLINED_ENTRY = "Profile change declined";
/** Changes this close together make one entry in the history. */
const ENTRY_GAP = 10 * 60_000;

const entry = (from: string, to: string, by: string, note: string) => ({
  statusHistory: { from, to, at: new Date(), by, note },
});

type HistoryRow = { to?: string | null; by?: string | null; at: Date };
/** Whether the last entry is the same change by the same person just now. */
const isRecent = (
  history: readonly HistoryRow[] | undefined,
  to: string,
  by: string,
) => {
  const last = history?.at(-1);
  return (
    last?.to === to &&
    last.by === by &&
    Date.now() - new Date(last.at).getTime() < ENTRY_GAP
  );
};

/** Saves the tutor's own words and terms; false once no longer approved. */
export async function saveProfile(
  id: string,
  change: Partial<{
    headline: string;
    experienceNote: string;
    format: string;
    area: string;
    expectedFee: number;
    hasPhoto: boolean;
  }>,
  by: string,
) {
  await connectToDatabase();
  const match = { _id: id, status: "ELIGIBLE" };
  const tutor = await TutorApplication.findOne(match)
    .select("statusHistory")
    .lean();
  if (!tutor) return false;
  const recent = isRecent(tutor.statusHistory, PROFILE_ENTRY, by);
  const result = await TutorApplication.updateOne(match, {
    $set: change,
    ...(!recent && { $push: entry("Profile", PROFILE_ENTRY, by, "") }),
  });
  return result.matchedCount > 0;
}

/** The next two return false when the page showed an older value. */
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
  const recent = isRecent(tutor.statusHistory, SCHEDULE_ENTRY, by);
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
