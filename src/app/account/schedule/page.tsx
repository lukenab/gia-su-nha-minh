import { requireTutorArea } from "@/features/accounts/server/tutor-area";
import { tutorMetadata } from "@/features/accounts/server/tutor-metadata";
import { renderTime } from "@/features/admin/components/list-view";
import { TutorSchedule } from "@/features/classes/components/tutor-schedule";

export const generateMetadata = () => tutorMetadata("schedule");
export const dynamic = "force-dynamic";

export default async function TutorSchedulePage() {
  const { rooms } = await requireTutorArea();
  return <TutorSchedule rooms={rooms} now={renderTime()} />;
}
