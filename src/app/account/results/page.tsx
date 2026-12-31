import {
  requireStudyRoom,
  type PageQuery,
} from "@/features/accounts/server/tutor-area";
import { learnerMetadata } from "@/features/accounts/server/tutor-metadata";
import { LearnerResults } from "@/features/classes/components/learner-class";

export const generateMetadata = () => learnerMetadata("results");
export const dynamic = "force-dynamic";

export default async function LearnerResultsPage({
  searchParams,
}: {
  searchParams: PageQuery;
}) {
  const { room } = await requireStudyRoom(searchParams);
  return <LearnerResults room={room} />;
}
