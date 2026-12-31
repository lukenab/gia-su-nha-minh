import {
  requireStudyRoom,
  type PageQuery,
} from "@/features/accounts/server/tutor-area";
import { learnerMetadata } from "@/features/accounts/server/tutor-metadata";
import { LearnerSyllabus } from "@/features/classes/components/learner-class";

export const generateMetadata = () => learnerMetadata("syllabus");
export const dynamic = "force-dynamic";

export default async function LearnerSyllabusPage({
  searchParams,
}: {
  searchParams: PageQuery;
}) {
  return <LearnerSyllabus {...await requireStudyRoom(searchParams)} />;
}
