import {
  TutorProfile,
  TutorWaiting,
} from "@/features/accounts/components/tutor-profile";
import { requireTutorArea } from "@/features/accounts/server/tutor-area";
import { tutorMetadata } from "@/features/accounts/server/tutor-metadata";

export const generateMetadata = () => tutorMetadata("profile");
export const dynamic = "force-dynamic";

export default async function TutorProfilePage() {
  const { portal, waiting } = await requireTutorArea({ waiting: true });
  return waiting ? (
    <TutorWaiting portal={portal} />
  ) : (
    <TutorProfile portal={portal} />
  );
}
