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
  "Confirmations can only be recorded after the tutor is introduced.":
    "introduceFirst",
  "This side's confirmation is already recorded.": "alreadyAgreed",
  "The tutor profile must be approved.": "tutorUnavailable",
  "The tutor profile is no longer approved.": "tutorUnavailable",
  "Both sides must confirm before lessons can be recorded as started.":
    "agreeFirst",
  "Reconcile and reverse the payment before closing a paid connection.":
    "reverseFirst",
  "The fee is only due after both sides agree to start lessons.": "agreeFirst",
  "The payment status does not allow this.": "paymentState",
  "The payment date must be between the connection's confirmation and now.":
    "paymentDate",
  "Enter the bank transfer reference or description.": "paymentReference",
  "Both sides must agree before an account can be issued.": "agreeFirst",
  "Enter a valid email address.": "accountEmail",
  "This email belongs to a team member.": "accountTeam",
  "This email already has an account with another role.": "accountRole",
  "This person already has an active account.": "accountActive",
  "The account is suspended.": "accountSuspended",
  "A password link was requested less than a minute ago.": "accountTooSoon",
  "The email could not be sent.": "accountNotEmailed",
  "The timetable clashes with another class.": "classClash",
  "This connection already has an open class.": "classExists",
  "A class can only be opened after the fee is recorded.": "classUnpaid",
  "End the class before undoing the payment.": "classOpen",
};

function errorKey(result: { status: number; error: string }): ErrorKey {
  const known = KNOWN[result.error];
  if (known) return known;
  if (result.error.startsWith("Cannot add a connection"))
    return "notConnectable";
  if (result.error.startsWith("The connection fee is now")) return "feeChanged";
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
