/*
 * Changes a tutor makes to their own approved profile. Subjects, levels,
 * experience and certificates were reviewed by the team, so for those the
 * tutor only leaves a request.
 */
import "server-only";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { ProfileInput } from "../profile.ts";
import type { PortalAccount } from "./portal.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { StudyClass } from "../../classes/server/model.ts";
import { saveProfile } from "../../tutor-applications/server/availability.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import {
  TutorPhoto,
  decodePhoto,
} from "../../tutor-applications/server/photo.ts";
import { MAX_EDIT_REQUESTS } from "../profile.ts";

const fail = (status: number, error: string) =>
  ({ ok: false, status, error }) as const;
const LOCKED = "The profile cannot be changed now.";
const done = { ok: true, data: {} } as const;

/** The newest application of the account, if it is approved. */
async function ownApproved(account: PortalAccount) {
  if (account.role !== "tutor") return null;
  await connectToDatabase();
  const tutor = await TutorApplication.findOne({
    _id: { $in: account.records },
  })
    .select("fullName status")
    .sort({ createdAt: -1 })
    .lean();
  return tutor?.status === "ELIGIBLE"
    ? { id: String(tutor._id), name: tutor.fullName }
    : null;
}

export async function changeOwnProfile(
  account: PortalAccount,
  input: ProfileInput,
): Promise<ServiceResult<object>> {
  const tutor = await ownApproved(account);
  if (!tutor) return fail(409, LOCKED);
  if (input.action === "request") {
    const { matchedCount } = await TutorApplication.updateOne(
      {
        _id: tutor.id,
        status: "ELIGIBLE",
        [`editRequests.${MAX_EDIT_REQUESTS - 1}`]: { $exists: false },
      },
      {
        $push: {
          editRequests: {
            field: input.field,
            text: input.text,
            at: new Date(),
          },
        },
      },
    );
    return matchedCount
      ? done
      : fail(422, "Too many requests are waiting for a review.");
  }
  const change =
    input.action === "intro"
      ? { headline: input.headline, experienceNote: input.bio }
      : {
          format: input.format,
          area: input.area,
          expectedFee: input.fee,
        };
  return (await saveProfile(tutor.id, change, tutor.name))
    ? done
    : fail(409, LOCKED);
}

export async function changeOwnPhoto(
  account: PortalAccount,
  dataUrl: string,
): Promise<ServiceResult<object>> {
  const tutor = await ownApproved(account);
  if (!tutor) return fail(409, LOCKED);
  const data = decodePhoto(dataUrl);
  if (!data) return fail(400, "The submitted data is not valid.");
  await TutorPhoto.updateOne(
    { application: tutor.id },
    { $set: { contentType: "image/jpeg", data, size: data.length } },
    { upsert: true },
  );
  return (await saveProfile(tutor.id, { hasPhoto: true }, tutor.name))
    ? done
    : fail(409, LOCKED);
}

/** The photo of the signed-in tutor, never of anyone else. */
export async function readOwnPhoto(account: PortalAccount) {
  if (account.role !== "tutor") return null;
  await connectToDatabase();
  const tutor = await TutorApplication.findOne({
    _id: { $in: account.records },
  })
    .select("_id")
    .sort({ createdAt: -1 })
    .lean();
  return tutor ? photoOf(tutor._id) : null;
}

/** The photo of a tutor this learner studies with, or has agreed to. */
export async function readTutorPhoto(account: PortalAccount, id: string) {
  if (account.role !== "learner" || !/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectToDatabase();
  const own = { request: { $in: account.records }, tutor: id };
  const known =
    (await StudyClass.exists(own)) ??
    (await Connection.exists({
      ...own,
      confirmedAt: { $ne: null },
      status: { $in: ["CONFIRMED", "STARTED"] },
    }));
  return known ? photoOf(id) : null;
}

async function photoOf(application: unknown) {
  const photo = await TutorPhoto.findOne({ application })
    .select("data contentType")
    .lean();
  if (!photo) return null;
  const { data, contentType } = photo as unknown as {
    data: Buffer | { buffer: ArrayBuffer };
    contentType: string;
  };
  return {
    contentType,
    bytes: new Uint8Array(
      Buffer.isBuffer(data) ? data : Buffer.from(data.buffer),
    ),
  };
}
