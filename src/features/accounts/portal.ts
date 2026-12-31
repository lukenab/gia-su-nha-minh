import { z } from "zod";

/** What a tutor may change; `expected` is the value the page showed. */
export const tutorChangeSchema = z.object({
  accepting: z.boolean(),
  expected: z.boolean(),
});
export type TutorChange = z.infer<typeof tutorChangeSchema>;
