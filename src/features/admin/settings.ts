/*
 * Team-wide admin settings: the contact deadline for learner requests and the
 * connection fee. Pure values and rules, shared by the server and the forms;
 * the public pages keep their own fixed wording.
 */
import { z } from "zod";

import { formatVnd } from "../../shared/lib/format.ts";

export const RESPONSE_HOURS = [12, 24, 48] as const;
export const MAX_FEE_AMOUNT = 1_000_000;

export type AdminSettings = {
  /** Hours the team has to contact a new learner request. */
  responseHours: (typeof RESPONSE_HOURS)[number];
  /** Connection fee in VND, for connections that are not paid yet. */
  feeAmount: number;
};

/** Used only while the team has never saved any settings. */
export const DEFAULT_ADMIN_SETTINGS: Readonly<AdminSettings> = {
  responseHours: 24,
  feeAmount: 50_000,
};

/** The contact deadline promised on the public pages; not a setting. */
export const PUBLIC_RESPONSE_HOURS = 24;

export const feeAmountSchema = z.number().int().min(0).max(MAX_FEE_AMOUNT);

export const adminSettingsSchema = z.object({
  responseHours: z.literal(RESPONSE_HOURS),
  feeAmount: feeAmountSchema,
});

/** `revision` is the one the person saw; 0 while nothing has been saved. */
export const updateAdminSettingsSchema = adminSettingsSchema.extend({
  revision: z.number().int().min(0),
});

/** Settings with what the settings screen needs to save them safely. */
export type AdminSettingsView = AdminSettings & {
  revision: number;
  updatedAt: string | null;
  updatedBy: string | null;
};

export const responseSlaMs = (settings: Pick<AdminSettings, "responseHours">) =>
  settings.responseHours * 60 * 60 * 1000;

/**
 * The fee to show and charge. A paid connection keeps the amount recorded
 * when it was paid; every other connection follows the current setting.
 */
export function connectionFee(
  connection: { paymentStatus?: string | null; feeAmount?: number | null },
  settings: Pick<AdminSettings, "feeAmount">,
) {
  return connection.paymentStatus === "PAID"
    ? (connection.feeAmount ?? DEFAULT_ADMIN_SETTINGS.feeAmount)
    : settings.feeAmount;
}

export const paymentHistoryText = {
  received: (amount: number) => `Received ${formatVnd(amount)}`,
  reversed: (amount: number) => `Payment reversed (${formatVnd(amount)})`,
};
