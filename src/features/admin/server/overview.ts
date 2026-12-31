/*
 * Reads for the admin overview: the work waiting for the team. Like every
 * admin read it needs the AdminActor from the guards, and it returns plain
 * values only.
 */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { classesToCheck } from "../../classes/server/status.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { demandAgainstTutors } from "../overview.ts";
import { responseSlaMs } from "../settings.ts";
import { Connection } from "./connection-model.ts";
import { getAdminSettings } from "./settings.ts";

const QUEUE_SIZE = 5;

export type QueueItem = {
  id: string;
  href: string;
  name: string;
  /** Requests: the goal. Tutors: the status. Fees: the tutor's name. */
  detail: string;
  at: string;
  /** Only for requests: when the contact deadline passes. */
  dueAt?: string;
};

type Lean = Record<string, unknown> & { _id: unknown };
const iso = (value: unknown) => new Date(value as Date).toISOString();

/** Open requests not yet introduced against tutors taking learners, now. */
export async function readDemand() {
  const [openGoals, tutors] = await Promise.all([
    LearnerRequest.find({ status: { $in: ["NEW", "CONTACTED", "SEARCHING"] } })
      .select("goal")
      .lean() as Promise<Lean[]>,
    TutorApplication.find({ status: "ELIGIBLE", acceptingStudents: true })
      .select("teachingAreas")
      .lean() as Promise<Lean[]>,
  ]);
  return demandAgainstTutors(
    openGoals.map((item) => String(item.goal)),
    tutors.map((item) => item.teachingAreas as string[]),
  );
}

/** What waits for the team right now; figures over time are in reports.ts. */
export async function getOverview(actor: AdminActor) {
  assertAdminActor(actor);
  await connectToDatabase();
  // The deadline is needed only for the overdue count, so the other reads do
  // not wait for it.
  const settingsRead = getAdminSettings(actor);
  const now = new Date();
  const toReview = { status: { $in: ["NEW", "REVIEWING"] } };
  const toCollect = {
    paymentStatus: "UNPAID",
    status: { $in: ["CONFIRMED", "STARTED"] },
  };

  const [
    settings,
    waiting,
    overdue,
    contactQueue,
    reviewCount,
    reviewQueue,
    feeCount,
    feeQueue,
    classes,
    demand,
  ] = await Promise.all([
    settingsRead,
    LearnerRequest.countDocuments({ status: "NEW" }),
    settingsRead.then((saved) =>
      LearnerRequest.countDocuments({
        status: "NEW",
        createdAt: { $lt: new Date(now.getTime() - responseSlaMs(saved)) },
      }),
    ),
    LearnerRequest.find({ status: "NEW" })
      .sort({ createdAt: 1 })
      .limit(QUEUE_SIZE)
      .select("fullName goal createdAt")
      .lean() as Promise<Lean[]>,
    TutorApplication.countDocuments(toReview),
    TutorApplication.find(toReview)
      .sort({ createdAt: 1 })
      .limit(QUEUE_SIZE)
      .select("fullName status createdAt")
      .lean() as Promise<Lean[]>,
    Connection.countDocuments(toCollect),
    Connection.find(toCollect)
      .sort({ confirmedAt: 1 })
      .limit(QUEUE_SIZE)
      .select("request tutor requestCode tutorCode confirmedAt")
      .lean() as Promise<Lean[]>,
    classesToCheck(QUEUE_SIZE),
    readDemand(),
  ]);

  const slaMs = responseSlaMs(settings);

  // Names are read only for the connections shown in the fee queue.
  const [feeLearners, feeTutors] = await Promise.all([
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

  return {
    responseHours: settings.responseHours,
    /** Fee still to collect for every connection in the fee queue. */
    feeAmount: settings.feeAmount,
    overdue,
    queues: {
      contact: {
        total: waiting,
        items: contactQueue.map((item): QueueItem => ({
          id: String(item._id),
          href: `/admin/requests/${String(item._id)}`,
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
          name: nameIn(feeLearners, item.request, item.requestCode),
          detail: nameIn(feeTutors, item.tutor, item.tutorCode),
          at: iso(item.confirmedAt ?? now),
        })),
      },
      classes,
    },
    demand,
  };
}

export type Overview = Awaited<ReturnType<typeof getOverview>>;
