/*
 * What learners and tutors see on their own page. Every query starts from
 * the records of the signed-in account. The other side's contact details are
 * only sent for agreed connections whose fee is recorded as received, and are
 * gone again when the connection ends or the payment is undone. Internal
 * notes and history never leave here; of the reviews, a tutor only learns
 * whether the certificates are verified.
 */
import "server-only";
import type { TutorChange } from "../portal.ts";
import type { EditField } from "../profile.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { currentFeeAmount } from "../../admin/server/settings.ts";
import { connectionFee } from "../../admin/settings.ts";
import { personHours } from "../../classes/server/busy.ts";
import { tutorUsedHours } from "../../classes/server/hours.ts";
import { listStudyClasses } from "../../classes/server/learning.ts";
import { StudyClass } from "../../classes/server/model.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { saveAccepting } from "../../tutor-applications/server/availability.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";

export type PortalAccount = {
  role: "learner" | "tutor";
  records: string[];
};

/** Both sides agreed, and nobody ended the connection since. */
const agreed = {
  confirmedAt: { $ne: null },
  status: { $in: ["CONFIRMED", "STARTED"] },
};

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => String(item)) : [];
const amount = (value: unknown) => (typeof value === "number" ? value : null);

const isPaid = (connection: { paymentStatus?: unknown }) =>
  connection.paymentStatus === "PAID";

/** Null until the fee is recorded, so nothing hidden reaches the browser. */
const contactOf = (row: Row, paid: boolean) =>
  paid
    ? {
        phone: text(row.phone),
        email: text(row.email),
        channel: text(row.preferredChannel),
      }
    : null;

const iso = (value: unknown) =>
  value ? new Date(value as Date).toISOString() : null;

const teachingOf = (row: Row) => ({
  areas: list(row.teachingAreas),
  otherArea: text(row.otherTeachingArea),
  experience: text(row.experience),
  format: text(row.format),
  slots: list(row.availabilitySlots),
  fee: amount(row.expectedFee),
});

/** Fields of a tutor's profile that a learner may see as well. */
const PROFILE_FIELDS =
  "fullName headline experienceNote hasPhoto teachingAreas otherTeachingArea learnerLevels experience format area availabilitySlots expectedFee certificateList certificates reviews.certificates.reviewed";

const profileOf = (tutor: Row) => ({
  name: text(tutor.fullName),
  teaching: teachingOf(tutor),
  headline: text(tutor.headline),
  bio: text(tutor.experienceNote),
  hasPhoto: tutor.hasPhoto === true,
  levels: list(tutor.learnerLevels),
  area: text(tutor.area),
  certificates: (
    (tutor.certificateList ?? []) as {
      type: string;
      name?: string;
      score?: string;
      year?: number | null;
    }[]
  ).map((item) => ({
    type: text(item.type),
    name: text(item.name),
    score: text(item.score),
    year: amount(item.year),
  })),
  /** Older applications only have this line of text. */
  certificatesText: text(tutor.certificates),
  certificatesVerified:
    (tutor.reviews as { certificates?: { reviewed?: boolean } } | undefined)
      ?.certificates?.reviewed === true,
});
export type TutorCard = ReturnType<typeof profileOf>;

async function byId(find: Promise<unknown>) {
  const rows = (await find) as (Row & { _id: unknown })[];
  return new Map(rows.map((row) => [String(row._id), row]));
}

/**
 * Everything the learner studies: one entry for each class, and one for each
 * agreed connection still waiting for its class. Running classes come first
 * and ended ones last.
 */
export async function getLearnerPortal(account: PortalAccount) {
  if (account.role !== "learner") throw new Error("Not a learner account");
  await connectToDatabase();
  const [connections, requests, feeAmount, hours, classes] = await Promise.all([
    Connection.find({ request: { $in: account.records } })
      .select(
        "request tutor status introducedAt confirmedAt paymentStatus paidAt feeAmount",
      )
      .sort({ confirmedAt: -1 })
      .lean(),
    LearnerRequest.find({ _id: { $in: account.records } })
      .select("goal availabilitySlots createdAt contactedAt")
      .sort({ createdAt: -1 })
      .lean(),
    currentFeeAmount(),
    personHours(LearnerRequest, account.records),
    listStudyClasses(account),
  ]);
  type ConnectionRow = (typeof connections)[number];
  const isAgreed = ({ status, confirmedAt }: ConnectionRow) =>
    confirmedAt != null && agreed.status.$in.includes(String(status));
  const withClass = new Set(classes.map((item) => item.connection));
  const waiting = connections.filter(
    (connection) =>
      isAgreed(connection) && !withClass.has(String(connection._id)),
  );
  const tutors = await byId(
    TutorApplication.find({
      _id: { $in: [...classes, ...waiting].map((item) => item.tutor) },
    })
      .select(`${PROFILE_FIELDS} phone email preferredChannel`)
      .lean(),
  );

  const courseOf = (
    tutorId: string,
    connection: ConnectionRow | undefined,
    study: (typeof classes)[number] | null,
  ) => {
    const tutor = tutors.get(tutorId);
    const profile = tutor ? profileOf(tutor) : null;
    const paid = connection ? isPaid(connection) : false;
    const request = requests.find(
      (item) => String(item._id) === String(connection?.request),
    );
    return {
      id: study ? study.room.id : String(connection!._id),
      room: study?.room ?? null,
      goal: study?.room.goal ?? text(request?.goal),
      paid,
      paidAt: paid ? iso(connection?.paidAt) : null,
      fee: connection ? connectionFee(connection, { feeAmount }) : null,
      steps: {
        sent: iso(request?.createdAt),
        discussed: iso(request?.contactedAt),
        introduced: iso(connection?.introducedAt),
        agreed: iso(connection?.confirmedAt),
      },
      tutor:
        tutor && profile
          ? {
              ...profile,
              id: tutorId,
              // Only what has been checked is shown to a learner.
              ...(!profile.certificatesVerified && {
                certificates: [],
                certificatesText: "",
              }),
              contact: contactOf(
                tutor,
                paid && connection !== undefined && isAgreed(connection),
              ),
            }
          : null,
    };
  };
  const studied = classes.map((study) =>
    courseOf(
      study.tutor,
      connections.find((item) => String(item._id) === study.connection),
      study,
    ),
  );
  return {
    courses: [
      ...studied.filter(({ room }) => room?.open),
      ...waiting.map((item) => courseOf(String(item.tutor), item, null)),
      ...studied.filter(({ room }) => !room?.open),
    ],
    /** Exact weekly hours, or none chosen yet. */
    hours,
    /** Wider time slots from the newest request. */
    slots: list(requests[0]?.availabilitySlots),
  };
}
export type LearnerPortal = Awaited<ReturnType<typeof getLearnerPortal>>;
export type Course = LearnerPortal["courses"][number];

export async function getTutorPortal(account: PortalAccount) {
  if (account.role !== "tutor") throw new Error("Not a tutor account");
  await connectToDatabase();
  const [tutor, connections, hours, usedHours] = await Promise.all([
    TutorApplication.findOne({ _id: { $in: account.records } })
      .select(
        `${PROFILE_FIELDS} status createdAt acceptingStudents education school major editRequests`,
      )
      .sort({ createdAt: -1 })
      .lean(),
    Connection.find({ ...agreed, tutor: { $in: account.records } })
      .select("request status paymentStatus")
      .sort({ confirmedAt: -1 })
      .lean(),
    personHours(TutorApplication, account.records),
    tutorUsedHours(account.records),
  ]);
  if (!tutor) return null;
  const [learners, classes] = await Promise.all([
    byId(
      LearnerRequest.find({ _id: { $in: connections.map((c) => c.request) } })
        .select("fullName phone email preferredChannel goal")
        .lean(),
    ),
    StudyClass.distinct("connection", {
      connection: { $in: connections.map((c) => c._id) },
    }),
  ]);
  const withClass = new Set(classes.map(String));
  return {
    ...profileOf(tutor),
    status: text(tutor.status),
    approved: tutor.status === "ELIGIBLE",
    submittedAt: new Date(tutor.createdAt).getTime(),
    accepting: tutor.acceptingStudents === true,
    education: {
      degree: text(tutor.education),
      school: text(tutor.school),
      major: text(tutor.major),
    },
    /** What the tutor asked the team to change, not reviewed yet. */
    requests: (
      (tutor.editRequests ?? []) as { _id: unknown; field: string }[]
    ).map((item) => ({
      id: String(item._id),
      field: item.field as EditField,
    })),
    hours,
    usedHours,
    learners: connections.flatMap((connection) => {
      const learner = learners.get(String(connection.request));
      return learner
        ? [
            {
              id: String(connection._id),
              hasClass: withClass.has(String(connection._id)),
              status: String(connection.status),
              name: text(learner.fullName),
              goal: text(learner.goal),
              contact: contactOf(learner, isPaid(connection)),
            },
          ]
        : [];
    }),
  };
}

/** Saves a tutor's own choice; false when it changed elsewhere meanwhile. */
export async function changeOwnAvailability(
  account: PortalAccount,
  change: TutorChange,
) {
  if (account.role !== "tutor") return false;
  await connectToDatabase();
  const tutor = await TutorApplication.findOne({
    _id: { $in: account.records },
  })
    .select("fullName")
    .sort({ createdAt: -1 })
    .lean();
  if (!tutor) return false;
  return saveAccepting(String(tutor._id), change, tutor.fullName, {
    status: "ELIGIBLE",
  });
}
