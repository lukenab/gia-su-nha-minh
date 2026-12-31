import { LearnerClass } from "@/features/accounts/components/learner-portal";
import {
  requireLearnerArea,
  type PageQuery,
} from "@/features/accounts/server/tutor-area";
import { learnerMetadata } from "@/features/accounts/server/tutor-metadata";

export const generateMetadata = () => learnerMetadata("class");
export const dynamic = "force-dynamic";

export default async function LearnerClassPage({
  searchParams,
}: {
  searchParams: PageQuery;
}) {
  const { course, portal } = await requireLearnerArea(searchParams);
  return (
    <LearnerClass course={course} hours={portal.hours} slots={portal.slots} />
  );
}
