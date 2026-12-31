import type { AdminLocale } from "../locale.ts";

import { account } from "./account.ts";
import { accounts } from "./accounts.ts";
import { auth } from "./auth.ts";
import { classes } from "./classes.ts";
import { connections } from "./connections.ts";
import { learning } from "./learning.ts";
import { overview } from "./overview.ts";
import { records } from "./records.ts";
import { reports } from "./reports.ts";
import { requests } from "./requests.ts";
import { settings } from "./settings.ts";
import { shell } from "./shell.ts";
import { teaching } from "./teaching.ts";
import { tutors } from "./tutors.ts";

/** One entry per area; each area file holds both languages side by side. */
export type AdminMessages = {
  auth: typeof auth.vi;
  shell: typeof shell.vi;
  overview: typeof overview.vi;
  reports: typeof reports.vi;
  settings: typeof settings.vi;
  records: typeof records.vi;
  requests: typeof requests.vi;
  tutors: typeof tutors.vi;
  connections: typeof connections.vi;
  classes: typeof classes.vi;
  teaching: typeof teaching.vi;
  learning: typeof learning.vi;
  account: typeof account.vi;
  accounts: typeof accounts.vi;
};

export const adminMessages: Record<AdminLocale, AdminMessages> = {
  vi: {
    auth: auth.vi,
    shell: shell.vi,
    overview: overview.vi,
    reports: reports.vi,
    settings: settings.vi,
    records: records.vi,
    requests: requests.vi,
    tutors: tutors.vi,
    connections: connections.vi,
    classes: classes.vi,
    teaching: teaching.vi,
    learning: learning.vi,
    account: account.vi,
    accounts: accounts.vi,
  },
  en: {
    auth: auth.en,
    shell: shell.en,
    overview: overview.en,
    reports: reports.en,
    settings: settings.en,
    records: records.en,
    requests: requests.en,
    tutors: tutors.en,
    connections: connections.en,
    classes: classes.en,
    teaching: teaching.en,
    learning: learning.en,
    account: account.en,
    accounts: accounts.en,
  },
};
