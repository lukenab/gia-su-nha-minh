/* The team applies or declines what a tutor asked to change. */
import "server-only";
import type { AdminActor } from "../../admin-auth/server/actor.ts";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { EditAnswer, EditChange } from "../edit-request.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { assertAdminActor } from "../../admin-auth/server/actor.ts";
import { MAX_CERTIFICATES } from "../edit-request.ts";
import { DECLINED_ENTRY, PROFILE_ENTRY } from "./availability.ts";
import { TutorApplication } from "./model.ts";

function valuesOf(change: EditChange) {
  switch (change.field) {
    case "areas":
      return {
        teachingAreas: change.areas,
        otherTeachingArea: change.areas.includes("other") ? change.other : "",
      };
    case "levels":
      return { learnerLevels: change.levels };
    case "experience":
      return { experience: change.experience };
    case "education":
      return {
        education: change.education,
        school: change.school,
        major: change.major,
      };
    case "certificates":
      return {};
  }
}

export async function answerEditRequest(
  id: string,
  { request, change }: EditAnswer,
  actor: AdminActor,
): Promise<ServiceResult<object>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const adds = change?.field === "certificates" ? change.certificate : null;
  const result = await TutorApplication.updateOne(
    {
      _id: id,
      // An answer to another field, or a second answer, changes nothing.
      editRequests: {
        $elemMatch: { _id: request, ...(change && { field: change.field }) },
      },
      ...(adds && {
        [`certificateList.${MAX_CERTIFICATES - 1}`]: { $exists: false },
      }),
    },
    {
      ...(change && !adds && { $set: valuesOf(change) }),
      $pull: { editRequests: { _id: request } },
      $push: {
        statusHistory: {
          from: "Profile",
          to: change ? PROFILE_ENTRY : DECLINED_ENTRY,
          at: new Date(),
          by: actor.operator,
          note: "",
        },
        ...(adds && { certificateList: adds }),
      },
    },
  );
  return result.matchedCount
    ? { ok: true, data: {} }
    : {
        ok: false,
        status: 409,
        error: "This request was already answered or cannot be applied.",
      };
}
