import { requireTutorArea } from "@/features/accounts/server/tutor-area";
import { tutorMetadata } from "@/features/accounts/server/tutor-metadata";
import { TutorClasses } from "@/features/classes/components/tutor-classes";

export const generateMetadata = () => tutorMetadata("classes");
export const dynamic = "force-dynamic";

export default async function TutorClassesPage() {
  const { rooms, portal } = await requireTutorArea();
  return (
    <TutorClasses
      rooms={rooms}
      waiting={portal.learners.filter(({ hasClass }) => !hasClass)}
    />
  );
}
