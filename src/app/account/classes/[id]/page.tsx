import { notFound } from "next/navigation";

import { requireTutorArea } from "@/features/accounts/server/tutor-area";
import { tutorMetadata } from "@/features/accounts/server/tutor-metadata";
import { TutorClass } from "@/features/classes/components/tutor-class";
import { getOwnClass } from "@/features/classes/server/teaching";

export const generateMetadata = () => tutorMetadata("classes");
export const dynamic = "force-dynamic";

export default async function TutorClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ account }, { id }] = await Promise.all([requireTutorArea(), params]);
  const own = await getOwnClass(account, id);
  if (!own) notFound();
  return <TutorClass {...own} />;
}
