/*
 * Filter helpers for the manual connection step. They narrow the list of
 * qualified tutors and show how a profile compares with a request. They do
 * not score, rank or pick anyone: the team decides.
 */
import type { AdminLocale } from "./i18n/locale.ts";

import { moneyText, optionLabels } from "./i18n/format.ts";
import { adminMessages } from "./i18n/messages/index.ts";
import { labelOf } from "./labels.ts";

export type MatchRequest = {
  goal: string;
  currentLevel: string;
  format: string;
  budgetMax?: number | null;
  availabilitySlots?: readonly string[] | null;
};

export type MatchTutor = {
  teachingAreas?: readonly string[] | null;
  learnerLevels?: readonly string[] | null;
  format: string;
  availabilitySlots?: readonly string[] | null;
  expectedFee?: number | null;
};

export type SoftFilters = { level: boolean; slots: boolean; fee: boolean };
export const noSoftFilters: SoftFilters = {
  level: false,
  slots: false,
  fee: false,
};

/** Teaching areas that satisfy each learner goal. Others are not filtered. */
const goalAreas: Record<string, readonly string[]> = {
  foundation: ["foundation"],
  communication: ["communication"],
  work: ["work"],
  ielts: ["ielts"],
  toeic: ["toeic"],
};

export function areasForGoal(goal: string): readonly string[] | null {
  return goalAreas[goal] ?? null;
}

/** Tutor formats that can serve a learner format. `null` means any. */
export function tutorFormatsFor(format: string): readonly string[] | null {
  if (format === "online") return ["online", "either"];
  if (format === "in_person") return ["in_person", "either"];
  return null;
}

/** MongoDB filter for qualified tutors; the caller adds the status. */
export function buildTutorFilter(
  request: MatchRequest,
  soft: SoftFilters = noSoftFilters,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const areas = areasForGoal(request.goal);
  if (areas) filter.teachingAreas = { $in: areas };
  const formats = tutorFormatsFor(request.format);
  if (formats) filter.format = { $in: formats };

  const and: Record<string, unknown>[] = [];
  if (soft.level && request.currentLevel !== "unsure") {
    and.push({ learnerLevels: request.currentLevel });
  }
  if (soft.slots && request.availabilitySlots?.length) {
    and.push({ availabilitySlots: { $in: request.availabilitySlots } });
  }
  if (soft.fee && request.budgetMax != null) {
    and.push({
      $or: [
        { expectedFee: null },
        { expectedFee: { $lte: request.budgetMax } },
      ],
    });
  }
  if (and.length) filter.$and = and;
  return filter;
}

export type CheckState = "match" | "mismatch" | "unknown";
export type MatchCheck = {
  key: "content" | "format" | "level" | "slots" | "fee";
  label: string;
  hard: boolean;
  state: CheckState;
  detail: string;
};

/** Labels and details are for the person choosing, in the page's language. */
export function compareTutor(
  request: MatchRequest,
  tutor: MatchTutor,
  locale: AdminLocale = "en",
): MatchCheck[] {
  const t = adminMessages[locale].requests.match.checks;
  const slotLabels = optionLabels(locale).slot;
  const known = (matches: boolean): CheckState =>
    matches ? "match" : "mismatch";

  const areas = areasForGoal(request.goal);
  const formats = tutorFormatsFor(request.format);
  const levelKnown = request.currentLevel !== "unsure";
  const wanted = request.availabilitySlots ?? [];
  const shared = wanted.filter((slot) =>
    tutor.availabilitySlots?.includes(slot),
  );
  const budget = request.budgetMax;
  const fee = tutor.expectedFee;

  return [
    {
      key: "content",
      label: t.content,
      hard: true,
      state: areas
        ? known(areas.some((area) => tutor.teachingAreas?.includes(area)))
        : "unknown",
      detail: areas ? t.contentKnown : t.contentUnknown,
    },
    {
      key: "format",
      label: t.format,
      hard: true,
      state: formats ? known(formats.includes(tutor.format)) : "unknown",
      detail: formats ? t.formatKnown : t.formatUnknown,
    },
    {
      key: "level",
      label: t.level,
      hard: false,
      state: levelKnown
        ? known(Boolean(tutor.learnerLevels?.includes(request.currentLevel)))
        : "unknown",
      detail: levelKnown ? t.levelKnown : t.levelUnknown,
    },
    {
      key: "slots",
      label: t.slots,
      hard: false,
      state: wanted.length ? known(shared.length > 0) : "unknown",
      detail: shared.length
        ? t.slotsShared(
            shared.map((slot) => labelOf(slotLabels, slot)).join(", "),
          )
        : wanted.length
          ? t.slotsNone
          : t.slotsUnknown,
    },
    budget == null || fee == null
      ? {
          key: "fee",
          label: t.fee,
          hard: false,
          state: "unknown",
          detail: budget == null ? t.feeNoBudget : t.feeNegotiable,
        }
      : {
          key: "fee",
          label: t.fee,
          hard: false,
          state: known(fee <= budget),
          detail: t.feeCompared(
            moneyText(fee, locale)!,
            moneyText(budget, locale)!,
          ),
        },
  ];
}

/** True when no hard criterion is a mismatch. */
export function passesHardCriteria(checks: readonly MatchCheck[]) {
  return checks.every((check) => !check.hard || check.state !== "mismatch");
}
