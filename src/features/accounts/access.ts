import { z } from "zod";

/** Account of a request or tutor profile, as the admin pages show it. */
export type AccountAccess =
  | { state: "none" }
  | { state: "expired"; email: string }
  | {
      state: "sent";
      email: string;
      /** False when the link exists but the email could not be sent. */
      emailed: boolean;
      until: string;
      /** Address of the activation page, without the site's origin. */
      path: string;
    }
  | { state: "active"; email: string; at: string }
  | { state: "suspended"; email: string; at: string };

export const issueAccountSchema = z.object({
  email: z.string().trim().min(1).max(120),
});
