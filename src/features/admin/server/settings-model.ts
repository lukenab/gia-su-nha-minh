import "server-only";
import mongoose, { Schema } from "mongoose";

import { RESPONSE_HOURS } from "../settings.ts";

/** The whole team shares one document; its fixed _id keeps it the only one. */
export const SETTINGS_ID = "team";

const values = {
  responseHours: { type: Number, enum: RESPONSE_HOURS, required: true },
  feeAmount: { type: Number, required: true },
};

const changeEntry = new Schema(
  {
    at: { type: Date, required: true },
    by: { type: String, required: true },
    from: { type: new Schema(values, { _id: false }), required: true },
    to: { type: new Schema(values, { _id: false }), required: true },
  },
  { _id: false },
);

const adminSettingsSchema = new Schema(
  {
    _id: { type: String, required: true },
    ...values,
    revision: { type: Number, required: true },
    updatedAt: { type: Date, required: true },
    updatedBy: { type: String, required: true },
    history: { type: [changeEntry], default: [] },
  },
  { collection: "admin_settings" },
);

export const AdminSettingsRecord =
  mongoose.models.AdminSettings ||
  mongoose.model("AdminSettings", adminSettingsSchema);
