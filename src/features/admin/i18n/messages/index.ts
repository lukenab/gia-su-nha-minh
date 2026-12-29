import type { AdminLocale } from "../locale.ts";

import { settings } from "./settings.ts";
import { shell } from "./shell.ts";

/** One entry per area; each area file holds both languages side by side. */
export type AdminMessages = {
  shell: typeof shell.vi;
  settings: typeof settings.vi;
};

export const adminMessages: Record<AdminLocale, AdminMessages> = {
  vi: { shell: shell.vi, settings: settings.vi },
  en: { shell: shell.en, settings: settings.en },
};
