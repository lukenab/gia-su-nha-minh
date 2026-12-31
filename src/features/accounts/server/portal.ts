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

const needsOf = (row: Row) => ({
  goal: text(row.goal),
  level: text(row.currentLevel),
  format: text(row.format),
  slots: list(row.availabilitySlots),
  availability: text(row.availability),
  budget: amount(row.budgetMax),
});

const teachingOf = (row: Row) => ({
  areas: list(row.teachingAreas),
  otherArea: text(row.otherTeachingArea),
  experience: text(row.experience),
  format: text(row.format),
  slots: list(row.availabilitySlots),
  fee: amount(row.expectedFee),
});

async function byId(find: Promise<unknown>) {
  const rows = (await find) as (Row & { _id: unknown })[];
  return new Map(rows.map((row) => [String(row._id), row]));
}

export async function getLearnerPortal(account: PortalAccount) {
  if (account.role !== "learner") throw new Error("Not a learner account");
  await connectToDatabase();
  const [connections, requests, feeAmount, hours] = await Promise.all([
    Connection.find({ ...agreed, request: { $in: account.records } })
      .select(
        "request tutor status statusUpdatedAt confirmedAt paymentStatus feeAmount",
      )
      .sort({ confirmedAt: -1 })
      .lean(),
    LearnerRequest.find({ _id: { $in: account.records } })
      .select(
        "goal currentLevel format availabilitySlots availability budgetMax",
      )
      .sort({ createdAt: -1 })
      .lean(),
    currentFeeAmount(),
    personHours(LearnerRequest, account.records),
  ]);
  const tutors = await byId(
    TutorApplication.find({ _id: { $in: connections.map((c) => c.tutor) } })
      .select(
        "fullName phone email preferredChannel teachingAreas otherTeachingArea experience format availabilitySlots expectedFee",
      )
      .lean(),
  );
  const needs = new Map(
    requests.map((request) => [String(request._id), needsOf(request)]),
  );
  return {
    connections: connections.map((connection) => {
      const tutor = tutors.get(String(connection.tutor));
      return {
        id: String(connection._id),
        started: connection.status === "STARTED",
        status: String(connection.status),
        updatedAt: new Date(connection.statusUpdatedAt).toISOString(),
        paid: isPaid(connection),
        fee: connectionFee(connection, { feeAmount }),
        tutor: tutor
          ? {
              name: text(tutor.fullName),
              contact: contactOf(tutor, isPaid(connection)),
              ...teachingOf(tutor),
            }
          : null,
        needs: needs.get(String(connection.request)) ?? null,
      };
    }),
    /** The latest request, shown when there is no connection. */
    latestNeeds: requests[0] ? needsOf(requests[0]) : null,
    /** Exact weekly hours, or none chosen yet. */
    hours,
  };
}

export async function getTutorPortal(account: PortalAccount) {
  if (account.role !== "tutor") throw new Error("Not a tutor account");
  await connectToDatabase();
  const [tutor, connections, hours, usedHours] = await Promise.all([
    TutorApplication.findOne({ _id: { $in: account.records } })
      .select(
        "fullName status createdAt headline experienceNote hasPhoto acceptingStudents teachingAreas otherTeachingArea learnerLevels experience format area availabilitySlots expectedFee education school major certificateList certificates reviews.certificates.reviewed editRequests",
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
    name: text(tutor.fullName),
    status: text(tutor.status),
    approved: tutor.status === "ELIGIBLE",
    submittedAt: new Date(tutor.createdAt).getTime(),
    accepting: tutor.acceptingStudents === true,
    teaching: teachingOf(tutor),
    headline: text(tutor.headline),
    bio: text(tutor.experienceNote),
    hasPhoto: tutor.hasPhoto === true,
    levels: list(tutor.learnerLevels),
    area: text(tutor.area),
    education: {
      degree: text(tutor.education),
      school: text(tutor.school),
      major: text(tutor.major),
    },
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
    certificatesVerified: tutor.reviews?.certificates?.reviewed === true,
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
