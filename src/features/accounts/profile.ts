/* What a tutor may change in their own profile, and what they ask the team. */
import { z } from "zod";

import { BIO_MAX, PHOTO_MAX_BYTES } from "../tutor-applications/limits.ts";
import { tutorFormatLabels } from "../tutor-applications/validation.ts";

export const HEADLINE_MAX = 90;
export const MIN_FEE = 50_000;
export const MAX_FEE = 2_000_000;
export const FEE_STEP = 10_000;
/** Waiting requests one tutor may have. */
export const MAX_EDIT_REQUESTS = 10;

export const editFields = [
  "areas",
  "levels",
  "experience",
  "education",
  "certificates",
] as const;
export type EditField = (typeof editFields)[number];

/**
 * A phone number, email or link. Learners get contact details only once the
 * class is confirmed, so an introduction must not carry them.
 */
export const hasContact = (text: string) =>
  /\d(?:[\s.-]?\d){8,}/.test(text) ||
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text) ||
  /https?:\/\/|www\.|\b(?:facebook|fb|zalo|instagram|tiktok)\.\w+/i.test(text);

const open = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((value) => !hasContact(value));

export const profileSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("intro"),
    headline: open(HEADLINE_MAX).min(1),
    bio: open(BIO_MAX),
  }),
  z
    .object({
      action: z.literal("teaching"),
      format: z.enum(
        Object.keys(tutorFormatLabels) as (keyof typeof tutorFormatLabels)[],
      ),
      area: z.string().trim().max(120),
      fee: z.number().int().min(MIN_FEE).max(MAX_FEE),
    })
    .refine(({ format, area }) => format === "online" || area.length >= 2),
  z.object({
    action: z.literal("request"),
    field: z.enum(editFields),
    text: z.string().trim().min(1).max(300),
  }),
]);
export type ProfileInput = z.infer<typeof profileSchema>;

/** A square JPEG the browser made, as a data URL. */
export const photoSchema = z.object({
  photo: z
    .string()
    .max(Math.ceil((PHOTO_MAX_BYTES * 4) / 3) + 40)
    .startsWith("data:image/jpeg;base64,"),
});
