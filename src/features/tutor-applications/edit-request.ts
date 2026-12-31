/* How the team answers a change a tutor asked for in their profile. */
import { z } from "zod";

import {
  educationLabels,
  experienceLabels,
  keysOf,
  teachingAreaLabels,
  tutorLevelLabels,
} from "../../shared/lib/options.ts";
import { certificateSchema } from "./validation.ts";

export const MAX_CERTIFICATES = 8;

const changeSchema = z.discriminatedUnion("field", [
  z
    .object({
      field: z.literal("areas"),
      areas: z.array(z.enum(keysOf(teachingAreaLabels))).min(1),
      other: z.string().trim().max(300),
    })
    .refine(({ areas, other }) => !areas.includes("other") || other.length > 1),
  z.object({
    field: z.literal("levels"),
    levels: z.array(z.enum(keysOf(tutorLevelLabels))).min(1),
  }),
  z.object({
    field: z.literal("experience"),
    experience: z.enum(keysOf(experienceLabels)),
  }),
  z.object({
    field: z.literal("education"),
    education: z.enum(keysOf(educationLabels)),
    school: z.string().trim().min(2).max(160),
    major: z.string().trim().max(160),
  }),
  z.object({
    field: z.literal("certificates"),
    certificate: certificateSchema,
  }),
]);

export const editAnswerSchema = z.object({
  request: z.string().regex(/^[a-f0-9]{24}$/i),
  /** Null leaves the profile as it is. */
  change: changeSchema.nullable(),
});
export type EditAnswer = z.infer<typeof editAnswerSchema>;
export type EditChange = z.infer<typeof changeSchema>;
