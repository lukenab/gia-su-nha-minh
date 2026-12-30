import { z } from "zod";

import { keysOf, slotLabels } from "../../shared/lib/options.ts";

export const teachingSlots = keysOf(slotLabels);

const slots = z.array(z.enum(teachingSlots)).max(teachingSlots.length);

/** What a tutor may change; `expected` is the value the page showed. */
export const tutorChangeSchema = z.union([
  z.object({ accepting: z.boolean(), expected: z.boolean() }),
  z.object({
    slots: slots
      .min(1)
      .refine((values) => new Set(values).size === values.length),
    expected: z.array(z.string().max(40)).max(20),
  }),
]);
export type TutorChange = z.infer<typeof tutorChangeSchema>;
