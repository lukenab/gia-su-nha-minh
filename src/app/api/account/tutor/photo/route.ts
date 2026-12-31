import { photoSchema } from "@/features/accounts/profile";
import { accountMutation } from "@/features/accounts/server/api";
import { photoResponse } from "@/features/accounts/server/photo-response";
import {
  changeOwnPhoto,
  readOwnPhoto,
} from "@/features/accounts/server/profile";
import { PHOTO_MAX_BYTES } from "@/features/tutor-applications/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The signed-in tutor's own photo. */
export function GET() {
  return photoResponse(readOwnPhoto);
}

export async function PUT(request: Request) {
  return accountMutation(request, {
    role: "tutor",
    schema: photoSchema,
    maxBody: Math.ceil((PHOTO_MAX_BYTES * 4) / 3) + 200,
    run: ({ photo }, account) => changeOwnPhoto(account, photo),
  });
}
