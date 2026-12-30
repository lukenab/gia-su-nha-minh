import { z } from "zod";

import { MIN_REASON_LENGTH } from "../../shared/lib/workflow.ts";

/** Tabs of the accounts page; `needs` people have no account yet. */
export const accountStates = [
  "needs",
  "waiting",
  "active",
  "suspended",
] as const;
export type AccountState = (typeof accountStates)[number];

export const accountActions = [
  "issued",
  "resent",
  "linked",
  "activated",
  "password_link",
  "suspended",
  "restored",
] as const;

export type AccountHistoryEntry = {
  action: (typeof accountActions)[number];
  at: Date;
  by?: string;
  note?: string;
};

export const manageAccountSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("password_link") }),
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().min(MIN_REASON_LENGTH).max(1000),
  }),
  z.object({ action: z.literal("restore") }),
  z.object({ action: z.literal("close") }),
]);
export type ManageAccount = z.infer<typeof manageAccountSchema>;
