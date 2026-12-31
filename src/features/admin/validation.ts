import { z } from "zod";

import {
  teachingAreaLabels,
  goalLabels,
  formatLabels,
  keysOf,
} from "../../shared/lib/options.ts";
import {
  MIN_REASON_LENGTH,
  connectionStatuses,
  learnerStatuses,
  tutorStatuses,
} from "../../shared/lib/workflow.ts";
import { accountStates } from "../accounts/manage.ts";
import { accountRoles } from "../accounts/roles.ts";
import { ROW_COUNTS, parseRowCount } from "./preferences.ts";

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);

const note = (max: number) => z.string().trim().max(max).default("");

export const learnerStatusChangeSchema = z.object({
  from: z.enum(learnerStatuses),
  to: z.enum(learnerStatuses),
  note: note(1000),
});
export const tutorStatusChangeSchema = z.object({
  from: z.enum(tutorStatuses),
  to: z.enum(tutorStatuses),
  note: note(1000),
});
export const connectionStatusChangeSchema = z.object({
  from: z.enum(connectionStatuses),
  to: z.enum(connectionStatuses),
  note: note(1000),
});

export const internalNoteSchema = z.object({
  note: z.string().trim().max(2000),
});

export const tutorReviewSchema = z.object({
  check: z.enum(["identity", "certificates", "experience"]),
  reviewed: z.boolean(),
  note: note(500),
  /** yyyy-mm-dd, the day the review was done. Defaults to today. */
  reviewedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const createConnectionSchema = z.object({
  requestId: objectIdSchema,
  tutorId: objectIdSchema,
  note: note(500),
});

export { MIN_REASON_LENGTH };

/* ---------------- list query strings ---------------- */

type Params = Record<string, string | string[] | undefined>;

function single(params: Params, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
) {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

function parsePage(params: Params) {
  const page = Number.parseInt(single(params, "page") ?? "1", 10);
  return Number.isFinite(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

/**
 * Page links name their number of rows, so the next page starts where this
 * one ends even when the window has changed; other links use the preferred one.
 */
function parseRows(params: Params, preferred: number): number {
  return parseRowCount(single(params, "rows")) ?? preferred;
}

function parseQuery(params: Params) {
  return (single(params, "q") ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
}

/**
 * List tabs group statuses by the work they need. `status` still narrows to
 * one exact status (filters and links from the overview use it).
 */
export const REQUEST_STAGES = {
  new: ["NEW"],
  active: ["CONTACTED", "SEARCHING", "INTRODUCED"],
  learning: ["STARTED"],
  closed: ["CLOSED"],
} as const;
export const TUTOR_STAGES = {
  review: ["NEW", "REVIEWING"],
  approved: ["ELIGIBLE"],
  rejected: ["INELIGIBLE"],
} as const;
export type RequestStage = keyof typeof REQUEST_STAGES;
export type TutorStage = keyof typeof TUTOR_STAGES;

/** `assignedTo` value for requests nobody handles yet. */
export const UNASSIGNED = "none";

export function parseRequestListParams(
  params: Params,
  rows: number = ROW_COUNTS[0],
) {
  return {
    page: parsePage(params),
    size: parseRows(params, rows),
    q: parseQuery(params),
    status: oneOf(single(params, "status"), learnerStatuses),
    stage: oneOf(
      single(params, "stage"),
      Object.keys(REQUEST_STAGES) as RequestStage[],
    ),
    assignedTo: (single(params, "assignedTo") ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 120),
    goal: oneOf(single(params, "goal"), keysOf(goalLabels)),
    format: oneOf(single(params, "format"), keysOf(formatLabels)),
    overdue: single(params, "overdue") === "1",
    sort: oneOf(single(params, "sort"), ["oldest"] as const),
  };
}

export function parseTutorListParams(
  params: Params,
  rows: number = ROW_COUNTS[0],
) {
  return {
    page: parsePage(params),
    size: parseRows(params, rows),
    q: parseQuery(params),
    status: oneOf(single(params, "status"), tutorStatuses),
    stage: oneOf(single(params, "stage"), [
      ...(Object.keys(TUTOR_STAGES) as TutorStage[]),
      "ready",
    ] as const),
    accepting: oneOf(single(params, "accepting"), ["yes", "no"] as const),
    area: oneOf(single(params, "area"), keysOf(teachingAreaLabels)),
    format: oneOf(single(params, "format"), [
      "online",
      "in_person",
      "either",
    ] as const),
    sort: oneOf(single(params, "sort"), ["oldest"] as const),
  };
}

export const PAYMENT_STATUSES = ["NOT_DUE", "UNPAID", "PAID"] as const;

/** List views by the work they need: a status, or a fee to collect. */
export const CONNECTION_STAGES = {
  introduce: { status: "REVIEWING" },
  waiting: { status: "INTRODUCED" },
  due: { paymentStatus: "UNPAID" },
  paid: { paymentStatus: "PAID" },
  ended: { status: "DECLINED" },
} as const;
export type ConnectionStage = keyof typeof CONNECTION_STAGES;

export function parseConnectionListParams(
  params: Params,
  rows: number = ROW_COUNTS[0],
) {
  return {
    page: parsePage(params),
    size: parseRows(params, rows),
    q: parseQuery(params),
    status: oneOf(single(params, "status"), connectionStatuses),
    stage: oneOf(
      single(params, "stage"),
      Object.keys(CONNECTION_STAGES) as ConnectionStage[],
    ),
    confirmed: single(params, "confirmed") === "1",
    payment: oneOf(single(params, "payment"), PAYMENT_STATUSES),
    sort: oneOf(single(params, "sort"), ["oldest"] as const),
  };
}

export function parseClassListParams(
  params: Params,
  rows: number = ROW_COUNTS[0],
) {
  return { page: parsePage(params), size: parseRows(params, rows) };
}

export function parseAccountListParams(
  params: Params,
  rows: number = ROW_COUNTS[0],
) {
  return {
    page: parsePage(params),
    size: parseRows(params, rows),
    q: parseQuery(params),
    state: oneOf(single(params, "state"), [...accountStates, "admins"]),
    role: oneOf(single(params, "role"), accountRoles),
  };
}

export function parseMatchParams(params: Params) {
  return {
    page: parsePage(params),
    soft: {
      level: single(params, "level") === "1",
      slots: single(params, "slots") === "1",
      fee: single(params, "fee") === "1",
    },
    showAll: single(params, "all") === "1",
  };
}

/** Most rows one bulk action or selected export can name. */
export const MAX_SELECTED = 100;

/** Ids picked in a list (`?ids=a,b`); null when nothing was picked. */
export function parseSelectedIds(params: Params) {
  const value = single(params, "ids");
  if (value === undefined) return null;
  return value
    .split(",")
    .filter((id) => objectIdSchema.safeParse(id).success)
    .slice(0, MAX_SELECTED);
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
