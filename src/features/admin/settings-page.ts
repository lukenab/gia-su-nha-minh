/*
 * Rules behind the settings page: which group the address asks for, reading
 * the fee as typed, and the text to show for an error from the account API.
 */
import { MAX_FEE_AMOUNT } from "./settings.ts";

export const SETTINGS_TABS = [
  "appearance",
  "workflow",
  "holidays",
  "notifications",
  "account",
] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

/** The group in `?tab=`; anything unknown opens the first one. */
export function parseSettingsTab(
  value: string | string[] | undefined,
): SettingsTab {
  return SETTINGS_TABS.find((tab) => tab === value) ?? SETTINGS_TABS[0];
}

export function settingsTabHref(tab: SettingsTab) {
  return tab === SETTINGS_TABS[0]
    ? "/admin/settings"
    : `/admin/settings?tab=${tab}`;
}

/** Two letters for the avatar: first and last word, or the only word. */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1
      ? `${words[0]?.[0] ?? ""}${words[words.length - 1]?.[0] ?? ""}`
      : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

export type FeeInput =
  | { ok: true; amount: number }
  | { ok: false; reason: "empty" | "invalid" };

/** Whole VND, with or without thousands separators: "60000", "60.000". */
export function parseFeeInput(text: string): FeeInput {
  const value = text.trim();
  if (!value) return { ok: false, reason: "empty" };
  if (!/^(\d+|\d{1,3}([., ])\d{3}(\2\d{3})*)$/.test(value.replace(/\s/g, " ")))
    return { ok: false, reason: "invalid" };
  const amount = Number(value.replace(/\D/g, ""));
  return amount <= MAX_FEE_AMOUNT
    ? { ok: true, amount }
    : { ok: false, reason: "invalid" };
}

/** Sent with a 401 like an expired session, but the person is signed in. */
export const WRONG_PASSWORD_ERROR = "The current password is incorrect.";

export type AccountErrorKey =
  | "network"
  | "session"
  | "unavailable"
  | "noAccount"
  | "name"
  | "wrongPassword"
  | "locked"
  | "tooShort"
  | "tooLong"
  | "containsEmail"
  | "tooEasy"
  | "samePassword"
  | "invalid";

/**
 * Which translated text fits a failed account call. The status decides where
 * it can; a 401 or a rejected new password also needs the server's wording.
 */
export function accountErrorKey(
  form: "name" | "password",
  { status, error }: { status: number; error: string },
): AccountErrorKey {
  switch (status) {
    case 0:
      return "network";
    case 401:
      return error === WRONG_PASSWORD_ERROR ? "wrongPassword" : "session";
    case 404:
      return "noAccount";
    case 429:
      return "locked";
    case 422:
      if (form === "name") return "name";
      if (/at least/.test(error)) return "tooShort";
      if (/at most/.test(error)) return "tooLong";
      if (/email name/.test(error)) return "containsEmail";
      if (/easy to guess/.test(error)) return "tooEasy";
      if (/different from/.test(error)) return "samePassword";
      return "invalid";
    default:
      return status >= 500 ? "unavailable" : "invalid";
  }
}

/** Minutes in "Try again in 15 minutes."; null when there are none. */
export function lockedMinutes(error: string) {
  const minutes = /(\d+) minutes/.exec(error)?.[1];
  return minutes ? Number(minutes) : null;
}
