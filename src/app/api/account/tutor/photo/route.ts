import { photoSchema } from "@/features/accounts/profile";
import { accountMutation } from "@/features/accounts/server/api";
import {
  changeOwnPhoto,
  readOwnPhoto,
} from "@/features/accounts/server/profile";
import { getAccountSession } from "@/features/accounts/server/session";
import { PHOTO_MAX_BYTES } from "@/features/tutor-applications/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The signed-in tutor's own photo. */
export async function GET() {
  try {
    const account = await getAccountSession();
    const photo = account && (await readOwnPhoto(account));
    if (!photo) return new Response(null, { status: 404 });
    return new Response(photo.bytes, {
      headers: {
        "Content-Type": photo.contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}

export async function PUT(request: Request) {
  return accountMutation(request, {
    role: "tutor",
    schema: photoSchema,
    maxBody: Math.ceil((PHOTO_MAX_BYTES * 4) / 3) + 200,
    run: ({ photo }, account) => changeOwnPhoto(account, photo),
  });
}
