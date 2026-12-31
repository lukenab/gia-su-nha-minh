import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { Account } from "../src/features/accounts/server/model.ts";
import { createAdminActor } from "../src/features/admin-auth/server/actor.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import { recordPayment } from "../src/features/admin/server/operations.ts";
import {
  addHoliday,
  listHolidays,
  removeHoliday,
} from "../src/features/classes/server/holidays.ts";
import {
  saveOwnHours,
  tutorUsedHours,
} from "../src/features/classes/server/hours.ts";
import { StudyClass } from "../src/features/classes/server/model.ts";
import {
  createClass,
  endClass,
  getClass,
  listClasses,
  listWaitingPairs,
  previewTimetable,
} from "../src/features/classes/server/service.ts";
import {
  classAttendance,
  classesToCheck,
  countClassesToCheck,
} from "../src/features/classes/server/status.ts";
import { addDays, weekdayOf } from "../src/features/classes/timetable.ts";
import {
  createClassSchema,
  earliestStart,
  endClassSchema,
  holidaySchema,
  hoursSchema,
  timetableSchema,
} from "../src/features/classes/validation.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";

const actor = createAdminActor("Tester");
const HOURS = ["2-18:00", "2-19:45", "5-18:00", "5-19:45"];
let count = 0;

async function withDb(run: () => Promise<void>) {
  const mongo = await MongoMemoryServer.create();
  const before = process.env.MONGODB_URI;
  process.env.MONGODB_URI = mongo.getUri("classes_test");
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await StudyClass.init();
    await run();
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
    if (before === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = before;
  }
}

const makeTutor = async (freeHours = HOURS) =>
  (
    await TutorApplication.create({
      referenceCode: `T-${++count}`,
      fullName: `Gia sư ${count}`,
      preferredChannel: "zalo",
      teachingAreas: ["ielts"],
      learnerLevels: ["basic"],
      experience: "one_to_two",
      format: "online",
      availabilitySlots: ["weekday_evening"],
      freeHours,
      consentAt: new Date(),
      status: "ELIGIBLE",
    })
  )._id;
const makeLearner = async (freeHours = HOURS) =>
  (
    await LearnerRequest.create({
      referenceCode: `L-${++count}`,
      fullName: `Học viên ${count}`,
      goal: "ielts",
      currentLevel: "basic",
      format: "online",
      availability: "Tối",
      freeHours,
      consentAt: new Date(),
    })
  )._id;
const connect = async (request: unknown, tutor: unknown, more = {}) =>
  String(
    (
      await Connection.create({
        request,
        tutor,
        requestCode: "L",
        tutorCode: "T",
        status: "CONFIRMED",
        statusUpdatedAt: new Date(),
        statusUpdatedBy: "Tester",
        confirmedAt: new Date(Date.now() - 6e5),
        paymentStatus: "PAID",
        paidAt: new Date(),
        paymentMethod: "cash",
        createdBy: "Tester",
        ...more,
      })
    )._id,
  );

const slot = (weekday: number, time: string) => ({ weekday, time });
const input = (connection: string, more = {}) =>
  createClassSchema.parse({
    connection,
    minutes: 90,
    count: 8,
    from: earliestStart(),
    format: "online",
    slots: [slot(2, "18:00"), slot(5, "18:00")],
    target: "Nói 5 phút",
    ...more,
  });
const ask = (connection: string, more = {}) =>
  previewTimetable(
    timetableSchema.parse({
      connection,
      minutes: 90,
      count: 8,
      from: earliestStart(),
      format: "online",
      perWeek: 2,
      ...more,
    }),
    actor,
  );
async function opened(connection: string, more = {}) {
  const result = await createClass(input(connection, more), actor);
  assert.ok(result.ok, JSON.stringify(result));
  return result.data.id;
}

test("a class needs a recorded fee and is opened once", async () => {
  await withDb(async () => {
    const tutor = await makeTutor();
    const unpaid = await connect(await makeLearner(), tutor, {
      paymentStatus: "UNPAID",
    });
    assert.equal((await createClass(input(unpaid), actor)).ok, false);
    assert.equal((await ask(unpaid)).ok, false);

    const paid = await connect(await makeLearner(), tutor);
    const waiting = await listWaitingPairs(actor);
    assert.deepEqual(
      waiting.map((pair) => [pair.id, pair.learnerReady, pair.tutorReady]),
      [[paid, true, true]],
    );
    const both = await Promise.all([
      createClass(input(paid), actor),
      createClass(input(paid), actor),
    ]);
    assert.ok(both.filter((result) => result.ok).length <= 1);
    if (!both.some((result) => result.ok)) await opened(paid);
    assert.equal(await StudyClass.countDocuments(), 1);
    const repeated = await createClass(input(paid), actor);
    assert.equal(!repeated.ok && repeated.status, 409);
    assert.deepEqual(await listWaitingPairs(actor), []);

    const { items } = await listClasses(actor, { page: 1, size: 10 });
    assert.equal(items.length, 1);
    assert.equal(items[0]!.planned, 8);
    assert.equal(items[0]!.held, 0);
    assert.equal(items[0]!.attendance, null);
    const saved = (await getClass(actor, items[0]!.id))!;
    assert.deepEqual(
      saved.room.lessons.map((lesson) => lesson.number),
      [1, 2, 3, 4, 5, 6, 7, 8],
    );
    assert.equal(await getClass(actor, "nope"), null);
  });
});

test("the server refuses clashes for the tutor and for the learner", async () => {
  await withDb(async () => {
    const [tutor, other, learner] = [
      await makeTutor(),
      await makeTutor(),
      await makeLearner(),
    ];
    await opened(await connect(learner, tutor));

    // The same tutor with someone else.
    const second = await connect(await makeLearner(), tutor);
    const refused = await createClass(input(second), actor);
    assert.equal(!refused.ok && refused.status, 409);
    const asked = await ask(second);
    assert.ok(asked.ok);
    assert.deepEqual(asked.data.suggestions[0]!.slots, [
      slot(2, "19:45"),
      slot(5, "19:45"),
    ]);
    assert.equal(
      asked.data.excluded.filter((item) => item.reason === "clash").length,
      2,
    );

    // The same learner with another tutor.
    const third = await connect(learner, other);
    const manual = await ask(third, { slots: [slot(2, "17:30")] });
    assert.ok(manual.ok);
    assert.equal(manual.data.manual!.clash!.side, "learner");
    assert.ok(manual.data.manual!.clashes >= 4);
    assert.equal(
      (await createClass(input(third, { slots: [slot(2, "17:30")] }), actor))
        .ok,
      false,
    );

    // The learner came back with a new request on the same account.
    const again = await makeLearner();
    await Account.create({
      email: "hv@example.com",
      role: "learner",
      records: [learner, again],
    });
    const fourth = await connect(again, other);
    assert.equal((await createClass(input(fourth), actor)).ok, false);
    await opened(fourth, { slots: [slot(2, "19:45"), slot(5, "19:45")] });
  });
});

test("two clashing classes opened at the same moment never both stay", async () => {
  await withDb(async () => {
    for (let round = 0; round < 8; round++) {
      const tutor = await makeTutor();
      const pairs = [
        await connect(await makeLearner(), tutor),
        await connect(await makeLearner(), tutor),
      ];
      await Promise.all(pairs.map((id) => createClass(input(id), actor)));
      assert.ok((await StudyClass.countDocuments({ tutor })) <= 1);
    }
  });
});

test("ending a class frees its hours, and guards the payment until then", async () => {
  await withDb(async () => {
    const tutor = await makeTutor();
    const connection = await connect(await makeLearner(), tutor);
    const id = await opened(connection);
    assert.deepEqual(await tutorUsedHours([String(tutor)]), [
      "2-18:00",
      "5-18:00",
    ]);
    const undo = async () =>
      recordPayment(
        connection,
        {
          action: "reverse",
          revision: (await Connection.findById(connection).lean())!
            .operationsRevision,
          note: "Ghi nhầm",
        } as Parameters<typeof recordPayment>[1],
        actor,
      );
    const kept = await undo();
    assert.equal(!kept.ok && kept.status, 422);

    const reason = "Học viên dừng học";
    const stale = await endClass(id, { revision: 5, reason }, actor);
    assert.equal(!stale.ok && stale.status, 409);
    assert.ok((await endClass(id, { revision: 0, reason }, actor)).ok);
    assert.equal(
      (await endClass(id, { revision: 1, reason }, actor)).ok,
      false,
    );
    assert.deepEqual(await tutorUsedHours([String(tutor)]), []);
    // Not in the general list again, but a new class can be opened for it.
    assert.deepEqual(await listWaitingPairs(actor), []);
    assert.equal((await listWaitingPairs(actor, connection)).length, 1);
    const next = await opened(connection);
    assert.deepEqual(await listWaitingPairs(actor, connection), []);
    assert.ok((await endClass(next, { revision: 0, reason }, actor)).ok);
    assert.ok((await undo()).ok);
  });
});

test("holidays are skipped and count the lessons already on them", async () => {
  await withDb(async () => {
    const connection = await connect(await makeLearner(), await makeTutor());
    const from = addDays(earliestStart(), 7);
    const holiday = { name: "Nghỉ lễ", from, to: addDays(from, 6) };
    const added = await addHoliday(holiday, actor);
    assert.ok(added.ok);
    const asked = await ask(connection);
    assert.ok(asked.ok);
    assert.deepEqual(asked.data.suggestions[0]!.skipped, ["Nghỉ lễ"]);
    await opened(connection);
    assert.equal((await listHolidays(actor))[0]!.lessons, 0);
    assert.ok((await removeHoliday(added.data.id, actor)).ok);
    assert.equal((await removeHoliday(added.data.id, actor)).ok, false);
    // Planned before the holiday was known: they stay and are counted.
    const later = addDays(from, 7);
    await addHoliday(
      { name: "Khác", from: later, to: addDays(later, 6) },
      actor,
    );
    assert.equal((await listHolidays(actor))[0]!.lessons, 2);
  });
});

test("the sidebar counts classes with unmarked lessons", async () => {
  await withDb(async () => {
    const id = await opened(
      await connect(await makeLearner(), await makeTutor()),
    );
    assert.equal(await countClassesToCheck(), 0);
    await StudyClass.updateOne(
      { _id: id },
      { "lessons.0.at": new Date(Date.now() - 864e5) },
    );
    assert.equal(await countClassesToCheck(), 1);

    // The overview names them, and repeated absence comes first.
    const other = await opened(
      await connect(await makeLearner(), await makeTutor()),
    );
    await StudyClass.updateOne(
      { _id: other },
      {
        "lessons.0.at": new Date(Date.now() - 3 * 864e5),
        "lessons.0.status": "absent",
        "lessons.1.at": new Date(Date.now() - 2 * 864e5),
        "lessons.1.status": "absent",
      },
    );
    const queue = await classesToCheck(5);
    assert.deepEqual([queue.open, queue.total], [2, 2]);
    assert.deepEqual(
      queue.items.map((item) => item.id),
      [String(other), String(id)],
    );
    assert.notEqual(queue.items[0]!.learnerName, "—");
    assert.equal((await classesToCheck(1)).items.length, 1);

    // An ended class still counts in the report of its period.
    await StudyClass.updateOne({ _id: other }, { open: false });
    assert.equal((await classesToCheck(5)).total, 1);
    const week = {
      start: new Date(Date.now() - 7 * 864e5),
      end: new Date(),
    };
    const report = await classAttendance(week, 10);
    assert.deepEqual([report.open, report.held, report.rate], [1, 2, 0]);
    assert.deepEqual(
      report.lowest.map((item) => [item.id, item.held]),
      [[String(other), 2]],
    );
  });
});

test("learners and tutors save their own hours", async () => {
  await withDb(async () => {
    const tutor = {
      role: "tutor" as const,
      records: [String(await makeTutor([]))],
    };
    const records = [
      String(await makeLearner([])),
      String(await makeLearner([])),
    ];
    const learner = { role: "learner" as const, records };
    const stranger = await makeLearner([]);
    const hours = ["2-18:00", "6-08:00"];

    assert.ok(await saveOwnHours(tutor, { hours, expected: [] }));
    const saved = (await TutorApplication.findById(tutor.records[0]).lean())!;
    assert.deepEqual(saved.freeHours, hours);
    // The team still finds tutors by the wider slots.
    assert.deepEqual(saved.availabilitySlots, [
      "weekday_evening",
      "weekend_morning",
    ]);
    assert.equal(await saveOwnHours(tutor, { hours, expected: [] }), false);
    await TutorApplication.updateOne(
      { _id: tutor.records[0] },
      { status: "REVIEWING" },
    );
    assert.equal(await saveOwnHours(tutor, { hours, expected: hours }), false);

    // A record from before this field existed.
    await LearnerRequest.collection.updateMany(
      {},
      { $unset: { freeHours: 1 } },
    );
    assert.ok(await saveOwnHours(learner, { hours, expected: [] }));
    for (const id of records)
      assert.deepEqual(
        (await LearnerRequest.findById(id).lean())!.freeHours,
        hours,
      );
    assert.equal(await saveOwnHours(learner, { hours, expected: [] }), false);
    assert.ok(
      !(await LearnerRequest.findById(stranger).lean())!.freeHours?.length,
    );
  });
});

test("the class forms refuse values that make no sense", () => {
  const id = "a".repeat(24);
  const valid = {
    connection: id,
    minutes: 60,
    count: 1,
    from: earliestStart(),
    format: "online",
    slots: [slot(1, "19:00")],
    target: "Nói 5 phút",
    place: "https://meet.example.com/a",
  };
  const passes = (more: object) =>
    createClassSchema.safeParse({ ...valid, ...more }).success;
  assert.ok(passes({}));
  assert.ok(passes({ place: "" }));
  assert.ok(passes({ format: "in_person", place: "12 Đường A" }));
  for (const more of [
    { place: "javascript:alert(1)" },
    { place: "phòng 2" },
    { count: 0 },
    { count: 61 },
    { minutes: 45 },
    { from: addDays(earliestStart(), -1) },
    { from: "2027-02-30" },
    { slots: [] },
    { slots: [slot(1, "19:00"), slot(1, "08:00")] },
    { slots: [slot(1, "25:00")] },
    { target: " " },
  ])
    assert.ok(!passes(more), JSON.stringify(more));

  const day = "2027-02-05";
  const holiday = (from: string, to: string) =>
    holidaySchema.safeParse({ name: "Tết", from, to }).success;
  assert.ok(holiday(day, day));
  assert.ok(!holiday(day, "2027-02-04"));
  assert.ok(!holiday(day, "2072-02-11"));
  assert.ok(!endClassSchema.safeParse({ revision: 0, reason: " " }).success);
  const hours = (list: string[]) =>
    hoursSchema.safeParse({ hours: list, expected: [] });
  assert.deepEqual(hours(["6-08:00", "2-18:00"]).data?.hours, [
    "2-18:00",
    "6-08:00",
  ]);
  for (const list of [[], ["2-18:15"], ["2-18:00", "2-18:00"]])
    assert.ok(!hours(list).success);
  assert.equal(weekdayOf("2027-01-03"), 0);
});
