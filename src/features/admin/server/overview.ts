/*
 * Reads for the admin overview. Like every admin read it needs the
 * AdminActor from the guards, and it returns plain values only.
 */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import {
  countInside,
  demandAgainstTutors,
  matchingFunnel,
  replyBuckets,
  replyRate,
  sumInside,
  windowsFor,
  type RangeKey,
} from "../overview.ts";
import { responseSlaMs } from "../settings.ts";
import { Connection } from "./connection-model.ts";
import { getAdminSettings } from "./settings.ts";

const QUEUE_SIZE = 5;

export type QueueItem = {
  id: string;
  href: string;
  code: string;
  name: string;
  /** Requests: the goal. Tutors: the status. Fees: the tutor's name. */
  detail: string;
  at: string;
  /** Only for requests: when the contact deadline passes. */
  dueAt?: string;
};

type Lean = Record<string, unknown> & { _id: unknown };
const iso = (value: unknown) => new Date(value as Date).toISOString();

export async function getOverview(actor: AdminActor, range: RangeKey) {
  assertAdminActor(actor);
  await connectToDatabase();
  // The deadline is needed only for the overdue count, so the other reads do
  // not wait for it.
  const settingsRead = getAdminSettings(actor);
  const now = new Date();
  const { current, previous } = windowsFor(range, now);

  const [
    settings,
    waiting,
    overdue,
    recent,
    contactedRecords,
    confirmed,
    paid,
    contactQueue,
    reviewCount,
    reviewQueue,
    feeCount,
    feeQueue,
    openGoals,
    tutors,
  ] = await Promise.all([
    settingsRead,
    LearnerRequest.countDocuments({ status: "NEW" }),
    settingsRead.then((saved) =>
      LearnerRequest.countDocuments({
        status: "NEW",
        createdAt: { $lt: new Date(now.getTime() - responseSlaMs(saved)) },
      }),
    ),
    // Requests received in the range: the reply chart and the funnel.
    LearnerRequest.find({ createdAt: { $gte: current.start } })
      .select("createdAt contactedAt status")
      .lean() as Promise<Lean[]>,
    // Contacts recorded in either window: the on-time rate and its change.
    LearnerRequest.find({ contactedAt: { $gte: previous.start } })
      .select("createdAt contactedAt")
      .lean() as Promise<Lean[]>,
    Connection.find({ confirmedAt: { $gte: previous.start } })
      .select("confirmedAt")
      .lean() as Promise<Lean[]>,
    Connection.find({ paymentStatus: "PAID", paidAt: { $gte: previous.start } })
      .select("paidAt feeAmount")
      .lean() as Promise<Lean[]>,
    LearnerRequest.find({ status: "NEW" })
      .sort({ createdAt: 1 })
      .limit(QUEUE_SIZE)
      .select("referenceCode fullName goal createdAt")
      .lean() as Promise<Lean[]>,
    TutorApplication.countDocuments({ status: { $in: ["NEW", "REVIEWING"] } }),
    TutorApplication.find({ status: { $in: ["NEW", "REVIEWING"] } })
      .sort({ createdAt: 1 })
      .limit(QUEUE_SIZE)
      .select("referenceCode fullName status createdAt")
      .lean() as Promise<Lean[]>,
    Connection.countDocuments({
      paymentStatus: "UNPAID",
      status: { $in: ["CONFIRMED", "STARTED"] },
    }),
    Connection.find({
      paymentStatus: "UNPAID",
      status: { $in: ["CONFIRMED", "STARTED"] },
    })
      .sort({ confirmedAt: 1 })
      .limit(QUEUE_SIZE)
      .select("request tutor requestCode tutorCode confirmedAt")
      .lean() as Promise<Lean[]>,
    LearnerRequest.find({ status: { $in: ["NEW", "CONTACTED", "SEARCHING"] } })
      .select("goal")
      .lean() as Promise<Lean[]>,
    TutorApplication.find({ status: "ELIGIBLE", acceptingStudents: true })
      .select("teachingAreas")
      .lean() as Promise<Lean[]>,
  ]);

  const slaMs = responseSlaMs(settings);

  // Names are read only for the connections shown in the fee queue.
  const [funnelConnections, feeLearners, feeTutors] = await Promise.all([
    Connection.find({ request: { $in: recent.map((r) => r._id) } })
      .select("request introducedAt confirmedAt paymentStatus")
      .lean() as Promise<Lean[]>,
    LearnerRequest.find({ _id: { $in: feeQueue.map((c) => c.request) } })
      .select("fullName")
      .lean() as Promise<Lean[]>,
    TutorApplication.find({ _id: { $in: feeQueue.map((c) => c.tutor) } })
      .select("fullName")
      .lean() as Promise<Lean[]>,
  ]);
  const nameIn = (docs: Lean[], id: unknown, fallback: unknown) =>
    String(
      docs.find((doc) => String(doc._id) === String(id))?.fullName ?? fallback,
    );

  const replyRecords = contactedRecords.map((item) => ({
    createdAt: item.createdAt as Date,
    contactedAt: item.contactedAt as Date,
  }));
  const confirmedAt = confirmed.map((item) => item.confirmedAt as Date);
  const payments = paid.map((item) => ({
    at: item.paidAt as Date,
    amount: Number(item.feeAmount ?? 0),
  }));

  return {
    range,
    responseHours: settings.responseHours,
    /** Fee still to collect for every connection in the fee queue. */
    feeAmount: settings.feeAmount,
    kpis: {
      waiting,
      overdue,
      replies: {
        current: replyRate(replyRecords, current, slaMs),
        previous: replyRate(replyRecords, previous, slaMs),
      },
      confirmed: {
        current: countInside(confirmedAt, current),
        previous: countInside(confirmedAt, previous),
      },
      revenue: {
        current: sumInside(payments, current),
        previous: sumInside(payments, previous),
      },
    },
    queues: {
      contact: {
        total: waiting,
        items: contactQueue.map((item): QueueItem => ({
          id: String(item._id),
          href: `/admin/requests/${String(item._id)}`,
          code: String(item.referenceCode),
          name: String(item.fullName),
          detail: String(item.goal),
          at: iso(item.createdAt),
          dueAt: new Date(
            new Date(item.createdAt as Date).getTime() + slaMs,
          ).toISOString(),
        })),
      },
      review: {
        total: reviewCount,
        items: reviewQueue.map((item): QueueItem => ({
          id: String(item._id),
          href: `/admin/tutors/${String(item._id)}`,
          code: String(item.referenceCode),
          name: String(item.fullName),
          detail: String(item.status),
          at: iso(item.createdAt),
        })),
      },
      fees: {
        total: feeCount,
        items: feeQueue.map((item): QueueItem => ({
          id: String(item._id),
          href: `/admin/connections/${String(item._id)}`,
          code: `${String(item.requestCode)} ↔ ${String(item.tutorCode)}`,
          name: nameIn(feeLearners, item.request, item.requestCode),
          detail: nameIn(feeTutors, item.tutor, item.tutorCode),
          at: iso(item.confirmedAt ?? now),
        })),
      },
    },
    replies: replyBuckets(
      recent.map((item) => ({
        createdAt: item.createdAt as Date,
        contactedAt: item.contactedAt as Date | null,
      })),
      range,
      now,
      slaMs,
    ),
    funnel: matchingFunnel(
      recent.map((item) => ({
        _id: item._id,
        contactedAt: item.contactedAt as Date | null,
      })),
      funnelConnections.map((item) => ({
        request: item.request,
        introducedAt: item.introducedAt as Date | null,
        confirmedAt: item.confirmedAt as Date | null,
        paymentStatus: item.paymentStatus as string | null,
      })),
    ),
    demand: demandAgainstTutors(
      openGoals.map((item) => String(item.goal)),
      tutors.map((item) => item.teachingAreas as string[]),
    ),
  };
}

export type Overview = Awaited<ReturnType<typeof getOverview>>;
