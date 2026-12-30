import "server-only";
import mongoose, { Schema } from "mongoose";

import { accountActions } from "../manage.ts";
import { accountRoles } from "../roles.ts";

/*
 * Accounts of learners and tutors. The team issues them; nobody signs up.
 * Administrators are separate (`admin_users` and ADMIN_ALLOWED_EMAILS).
 * An account works once it is activated from the link the team sent.
 */
const historyEntry = new Schema(
  {
    action: { type: String, enum: accountActions, required: true },
    at: { type: Date, required: true },
    /** Empty when the person did it, e.g. activating the account. */
    by: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  { _id: false },
);

const accountSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    role: { type: String, enum: accountRoles, required: true },
    name: { type: String, default: "" },
    // Learner requests or tutor applications this person may see. A learner
    // who comes back keeps the account and gets another request here.
    records: { type: [Schema.Types.ObjectId], default: [], index: true },
    // The link is made from the nonce and the server secret, so it can be
    // copied again but cannot be read from the database alone.
    inviteNonce: { type: String, default: "" },
    inviteTokenHash: { type: String, default: null, index: true },
    inviteExpiresAt: { type: Date, default: null },
    invitedAt: { type: Date, default: null },
    invitedBy: { type: String, default: "" },
    inviteEmailed: { type: Boolean, default: false },
    activatedAt: { type: Date, default: null },
    termsAcceptedAt: { type: Date, default: null },
    // The fields below have the same names as in `admin_users`, because
    // password sign-in and reset are shared (admin-auth/server/auth.ts).
    passwordHash: { type: String, default: null },
    passwordUpdatedAt: { type: Date, default: null },
    failedLoginCount: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    resetTokenHash: { type: String, default: null, index: true },
    resetTokenExpiresAt: { type: Date, default: null },
    resetRequestedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    lastLoginMethod: { type: String, default: "" },
    // While set, nobody can sign in and open sessions stop working.
    suspendedAt: { type: Date, default: null },
    history: { type: [historyEntry], default: [] },
  },
  { timestamps: true, collection: "accounts" },
);

export const Account =
  mongoose.models.Account || mongoose.model("Account", accountSchema);
