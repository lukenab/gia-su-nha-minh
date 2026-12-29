import "server-only";
import { cookies } from "next/headers";

import { parseRange } from "@/features/admin/overview";
import {
  DENSITY_COOKIE,
  parseTableDensity,
  RANGE_COOKIE,
} from "@/features/admin/preferences";

/** Display choices of this request, for Server Components under /admin. */
export async function getDisplayPreferences() {
  const store = await cookies();
  return {
    density: parseTableDensity(store.get(DENSITY_COOKIE)?.value),
    range: parseRange(store.get(RANGE_COOKIE)?.value),
  };
}
