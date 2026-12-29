import { z } from "zod";

import { feeAmountSchema } from "./settings.ts";
import { MAX_SELECTED, objectIdSchema } from "./validation.ts";

export const assignmentSchema = z.object({
  email: z.string().max(120),
  expected: z.string().max(120),
});
/** One assignee for several requests; `expected` is what the page showed. */
export const bulkAssignmentSchema = z.object({
  email: z.string().max(120),
  items: z
    .array(z.object({ id: objectIdSchema, expected: z.string().max(120) }))
    .min(1)
    .max(MAX_SELECTED),
});
export const availabilitySchema = z.object({
  accepting: z.boolean(),
  expected: z.boolean().nullable(),
});
export const confirmationSchema = z.object({
  side: z.enum(["learner", "tutor"]),
  revision: z.number().int().min(0),
  note: z.string().trim().min(3).max(500),
});
export const paymentSchema = z.object({
  action: z.enum(["receive", "reverse"]),
  revision: z.number().int().min(0),
  method: z.enum(["transfer", "cash"]),
  reference: z.string().trim().max(120),
  paidOn: z.string().max(40),
  /** The fee the form showed; recording a payment is refused without it. */
  amount: feeAmountSchema.optional(),
  note: z.string().trim().min(3).max(500),
});
