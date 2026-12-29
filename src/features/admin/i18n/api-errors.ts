import type { AdminLocale } from "./locale.ts";

import { adminMessages, type AdminMessages } from "./messages/index.ts";

type ErrorKey = keyof AdminMessages["records"]["errors"];

/** Exact answers of the admin API that say more than their status code. */
const KNOWN: Record<string, ErrorKey> = {
  "This team member has no authorised admin account.": "noAccount",
  "Contact the learner and record “Contacted” before connecting a tutor.":
    "contactFirst",
  "Only approved tutor profiles can be connected.": "tutorNotApproved",
  "The tutor has not confirmed they are taking new learners.":
    "tutorNotAccepting",
  "Add a short note on what you reviewed (for example documents or sources checked).":
    "reviewNote",
  "The review date is not valid.": "reviewDate",
  "The review date cannot be in the future.": "reviewDate",
  "Reviews can only be recorded while the profile is “In review”.":
    "reviewLocked",
  "This tutor is already recorded for this request.": "duplicate",
};

function errorKey(result: { status: number; error: string }): ErrorKey {
  const known = KNOWN[result.error];
  if (known) return known;
  if (result.error.startsWith("Cannot add a connection"))
    return "notConnectable";
  if (/^Record the .* review before approving/.test(result.error))
    return "reviewsMissing";
  switch (result.status) {
    case 0:
      return "offline";
    case 400:
    case 422:
      return "invalid";
    case 404:
      return "notFound";
    case 409:
      return "stale";
    default:
      return "generic";
  }
}

/** The admin API answers in English; this is the same error in `locale`. */
export function apiErrorText(
  result: { status: number; error: string },
  locale: AdminLocale,
) {
  if (locale === "en") return result.error;
  return adminMessages[locale].records.errors[errorKey(result)];
}
