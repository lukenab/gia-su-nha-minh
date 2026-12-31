import {
  loadAccountArea,
  requireStudyRoom,
  requireTutorArea,
  type PageQuery,
} from "@/features/accounts/server/tutor-area";
import {
  learnerMetadata,
  tutorMetadata,
} from "@/features/accounts/server/tutor-metadata";
import { renderTime } from "@/features/admin/components/list-view";
import { LearnerSchedule } from "@/features/classes/components/learner-class";
import { TutorSchedule } from "@/features/classes/components/tutor-schedule";

const isLearner = async () => (await loadAccountArea()).kind === "learner";

export const generateMetadata = async () =>
  (await isLearner()) ? learnerMetadata("schedule") : tutorMetadata("schedule");
export const dynamic = "force-dynamic";

/** The lessons of a learner's class, or the week of a tutor. */
export default async function SchedulePage({
  searchParams,
}: {
  searchParams: PageQuery;
}) {
  if (await isLearner())
    return <LearnerSchedule {...await requireStudyRoom(searchParams)} />;
  const { rooms } = await requireTutorArea();
  return <TutorSchedule rooms={rooms} now={renderTime()} />;
}
