/*
 * Agreements and payments are stored as fixed English sentences (see
 * server/operations.ts). These show the same entries in the page's language;
 * anything else was typed by a person and stays as it is.
 */
import type { AdminLocale } from "./locale.ts";

import { formatDateTime } from "../../../shared/lib/format.ts";
import { moneyText } from "./format.ts";
import { adminMessages } from "./messages/index.ts";

export function operationText(text: string, locale: AdminLocale) {
  const t = adminMessages[locale].connections.activity;
  if (text === "Learner agreed") return t.learnerAgreed;
  if (text === "Tutor agreed") return t.tutorAgreed;
  const money = /^(Received |Payment reversed \()([\d,]+) VND\)?$/.exec(text);
  if (!money) return text;
  const amount = moneyText(Number(money[2]!.replaceAll(",", "")), locale)!;
  return money[1] === "Received " ? t.received(amount) : t.reversed(amount);
}

/** A payment's note is stored as `note | method | reference | time`. */
export function operationNote(note: string | undefined, locale: AdminLocale) {
  if (!note) return note;
  const t = adminMessages[locale].connections;
  if (note === "Both sides' agreement recorded.") return t.activity.bothAgreed;
  const parts = /^([^]*) \| (transfer|cash) \| ([^]*) \| ([^|]*)$/.exec(note);
  if (!parts) return note;
  const [, text, method, reference, time] = parts;
  return [
    text,
    t.method[method as keyof typeof t.method],
    reference,
    formatDateTime(time),
  ]
    .filter((part) => part && part !== "—")
    .join(" · ");
}
