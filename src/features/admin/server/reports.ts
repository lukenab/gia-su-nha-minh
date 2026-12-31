/*
 * Reads for the admin reports: how matching and classes went over a period.
 * Like every admin read they need the AdminActor from the guards, and they
 * return plain values only.
 */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { classAttendance } from "../../classes/server/status.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import {
  countInside,
  matchingFunnel,
  replyBuckets,
  replyRate,
  sumInside,
  windowsFor,
  type RangeKey,
} from "../overview.ts";
import { responseSlaMs } from "../settings.ts";
import { Connection } from "./connection-model.ts";
import { readDemand } from "./overview.ts";
import { getAdminSettings } from "./settings.ts";

/** Classes listed by attendance; the rest are on the classes page. */
const CLASS_ROWS = 10;

type Lean = Record<string, unknown> & { _id: unknown };

export async function getMatchingReport(actor: AdminActor, range: RangeKey) {
  assertAdminActor(actor);
  await connectToDatabase();
  const now = new Date();
  const { current, previous } = windowsFor(range, now);

  const [settings, recent, contactedRecords, confirmed, paid, demand] =
    await Promise.all([
      getAdminSettings(actor),
      // Requests received in the range: the reply chart and the funnel.
      LearnerRequest.find({ createdAt: { $gte: current.start } })
        .select("createdAt contactedAt")
        .lean() as Promise<Lean[]>,
      // Contacts recorded in either window: the on-time rate and its change.
      LearnerRequest.find({ contactedAt: { $gte: previous.start } })
        .select("createdAt contactedAt")
        .lean() as Promise<Lean[]>,
      Connection.find({ confirmedAt: { $gte: previous.start } })
        .select("confirmedAt")
        .lean() as Promise<Lean[]>,
      Connection.find({
        paymentStatus: "PAID",
        paidAt: { $gte: previous.start },
      })
        .select("paidAt feeAmount")
        .lean() as Promise<Lean[]>,
      readDemand(),
    ]);
  const funnelConnections = (await Connection.find({
    request: { $in: recent.map((r) => r._id) },
  })
    .select("request introducedAt confirmedAt paymentStatus")
    .lean()) as Lean[];

  const slaMs = responseSlaMs(settings);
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
    responseHours: settings.responseHours,
    kpis: {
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
    demand,
  };
}

export async function getClassReport(actor: AdminActor, range: RangeKey) {
  assertAdminActor(actor);
  return classAttendance(windowsFor(range).current, CLASS_ROWS);
}

export type MatchingReport = Awaited<ReturnType<typeof getMatchingReport>>;
export type ClassReport = Awaited<ReturnType<typeof getClassReport>>;
