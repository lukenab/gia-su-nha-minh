import { NextResponse } from "next/server";

import { requireAdminApi } from "@/features/admin-auth/server/guard";
import { adminMutation } from "@/features/admin/server/api";
import {
  getAdminSettings,
  updateAdminSettings,
} from "@/features/admin/server/settings";
import { updateAdminSettingsSchema } from "@/features/admin/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Team-wide settings, with the revision needed to save them. */
export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;
  try {
    return NextResponse.json(await getAdminSettings(auth.actor), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load the settings. Please try again." },
      { status: 503 },
    );
  }
}

export async function PATCH(request: Request) {
  return adminMutation(request, {
    schema: updateAdminSettingsSchema,
    run: (input, actor) => updateAdminSettings(input, actor),
  });
}
