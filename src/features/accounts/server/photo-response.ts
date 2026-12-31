import "server-only";
import { getAccountSession } from "./session";

type Account = NonNullable<Awaited<ReturnType<typeof getAccountSession>>>;
type Photo = { bytes: Uint8Array<ArrayBuffer>; contentType: string };

/** A tutor's photo for the signed-in account, or 404 when it may not see it. */
export async function photoResponse(
  read: (account: Account) => Promise<Photo | null>,
) {
  try {
    const account = await getAccountSession();
    const photo = account && (await read(account));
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
