/*
 * Reads and writes the team-wide admin settings. Like every admin read and
 * write it needs the AdminActor from the guards. A failed read throws: the
 * defaults stand for "never saved", not for "could not be read".
 */
import "server-only";
import type { z } from "zod";

import { cache } from "react";

import type { ServiceResult } from "./service.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import {
  DEFAULT_ADMIN_SETTINGS,
  adminSettingsSchema,
  type AdminSettingsView,
  type updateAdminSettingsSchema,
} from "../settings.ts";
import { AdminSettingsRecord, SETTINGS_ID } from "./settings-model.ts";

const stale = (): ServiceResult<never> => ({
  ok: false,
  status: 409,
  error:
    "The settings were changed elsewhere. Reload the page to see the latest values before saving.",
});

async function loadSettings(): Promise<AdminSettingsView> {
  await connectToDatabase();
  const saved = await AdminSettingsRecord.findById(SETTINGS_ID)
    .select("responseHours feeAmount revision updatedAt updatedBy")
    .lean();
  if (!saved)
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      revision: 0,
      updatedAt: null,
      updatedBy: null,
    };
  return {
    // Rejects values edited by hand into something the admin cannot use.
    ...adminSettingsSchema.parse(saved),
    revision: Number(saved.revision),
    updatedAt: new Date(saved.updatedAt).toISOString(),
    updatedBy: String(saved.updatedBy),
  };
}

/** One read per page render, however many queries on the page need it. */
const loadSettingsOnce = cache(loadSettings);

export async function getAdminSettings(
  actor: AdminActor,
): Promise<AdminSettingsView> {
  assertAdminActor(actor);
  return loadSettingsOnce();
}

/** The current connection fee, for the page of a learner who owes it. */
export async function currentFeeAmount() {
  return (await loadSettingsOnce()).feeAmount;
}

export async function updateAdminSettings(
  input: z.infer<typeof updateAdminSettingsSchema>,
  actor: AdminActor,
): Promise<ServiceResult<AdminSettingsView>> {
  assertAdminActor(actor);
  const current = await loadSettings();
  if (current.revision !== input.revision) return stale();

  const from = {
    responseHours: current.responseHours,
    feeAmount: current.feeAmount,
  };
  const to = {
    responseHours: input.responseHours,
    feeAmount: input.feeAmount,
  };
  // Saving the same values again is not a change worth recording.
  if (
    from.responseHours === to.responseHours &&
    from.feeAmount === to.feeAmount
  )
    return { ok: true, data: current };

  const now = new Date();
  const revision = input.revision + 1;
  const change = { at: now, by: actor.operator, from, to };
  const set = { ...to, updatedAt: now, updatedBy: actor.operator };
  if (input.revision === 0) {
    try {
      await AdminSettingsRecord.create({
        _id: SETTINGS_ID,
        ...set,
        revision,
        history: [change],
      });
    } catch (error) {
      // Two people saved for the first time: the fixed _id lets one through.
      if ((error as { code?: number }).code === 11000) return stale();
      throw error;
    }
  } else {
    const result = await AdminSettingsRecord.updateOne(
      { _id: SETTINGS_ID, revision: input.revision },
      { $set: { ...set, revision }, $push: { history: change } },
    );
    if (!result.matchedCount) return stale();
  }
  return {
    ok: true,
    data: {
      ...to,
      revision,
      updatedAt: now.toISOString(),
      updatedBy: actor.operator,
    },
  };
}
