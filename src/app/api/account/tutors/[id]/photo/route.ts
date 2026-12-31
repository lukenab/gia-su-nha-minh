import { photoResponse } from "@/features/accounts/server/photo-response";
import { readTutorPhoto } from "@/features/accounts/server/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The photo of a tutor of the signed-in learner. */
export async function GET(
  ...[, context]: [Request, { params: Promise<{ id: string }> }]
) {
  const { id } = await context.params;
  return photoResponse((account) => readTutorPhoto(account, id));
}
