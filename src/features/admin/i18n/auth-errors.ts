import type { AdminMessages } from "./messages/index.ts";

type Errors = AdminMessages["auth"]["errors"];

/** Answers of the sign-in and password APIs, which are always in English. */
const KNOWN: [RegExp, Exclude<keyof Errors, "locked">][] = [
  [/^Enter your email and password/, "missing"],
  [/^The email or password is incorrect/, "wrong"],
  [/^This account is suspended/, "suspended"],
  [/^The link is not valid/, "link"],
  [/^Enter a display name/, "name"],
  [/needs at least \d+ characters/, "tooShort"],
  [/at most \d+ characters/, "tooLong"],
  [/contain your email name/, "containsEmail"],
  [/too easy to guess/, "tooEasy"],
];

/** An API answer, or the name of an error, in the language of `errors`. */
export function authErrorText(error: unknown, errors: Errors) {
  const text = typeof error === "string" ? error : "";
  if (Object.hasOwn(errors, text) && text !== "locked")
    return errors[text as Exclude<keyof Errors, "locked">];
  const minutes = /^Too many failed sign-ins.* (\d+) minutes/.exec(text)?.[1];
  if (minutes) return errors.locked(Number(minutes));
  const known = KNOWN.find(([pattern]) => pattern.test(text))?.[1];
  return errors[known ?? "unavailable"];
}
