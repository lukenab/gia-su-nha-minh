import "server-only";
import { cookies } from "next/headers";

import { ADMIN_LOCALE_COOKIE, parseAdminLocale } from "./locale";
import { adminMessages } from "./messages";

/** Language of this request, for Server Components under /admin. */
export async function getAdminLocale() {
  return parseAdminLocale((await cookies()).get(ADMIN_LOCALE_COOKIE)?.value);
}

/** Text in the language of this request. */
export async function getAdminMessages() {
  return adminMessages[await getAdminLocale()];
}
