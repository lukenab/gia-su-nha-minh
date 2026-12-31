import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import type { LearningInput } from "../src/features/classes/validation.ts";

import { getLearnerPortal } from "../src/features/accounts/server/portal.ts";
import { readTutorPhoto } from "../src/features/accounts/server/profile.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import { tasksOf } from "../src/features/classes/room.ts";
import {
  askTutor,
  listStudyClasses,
} from "../src/features/classes/server/learning.ts";
import { StudyClass } from "../src/features/classes/server/model.ts";
import { getOwnClass, teach } from "../src/features/classes/server/teaching.ts";
import { learningRequestSchema } from "../src/features/classes/validation.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";
import { TutorPhoto } from "../src/features/tutor-applications/server/photo.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
let count = 0;

async function withDb(run: () => Promise<void>) {
  const mongo = await MongoMemoryServer.create();
  const before = process.env.MONGODB_URI;
  process.env.MONGODB_URI = mongo.getUri("learning_test");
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

async function makeTutor(more = {}) {
  const tutor = await TutorApplication.create({
    referenceCode: `T-${++count}`,
    fullName: `Gia sư ${count}`,
    phone: "0900000009",
    email: "giasu@example.com",
    preferredChannel: "zalo",
    teachingAreas: ["ielts"],
    learnerLevels: ["basic"],
    experience: "one_to_two",
    format: "online",
    availabilitySlots: ["weekday_evening"],
    certificateList: [{ type: "ielts", score: "7.5", year: 2025 }],
    certificates: "IELTS 7.5",
    internalNote: "bí mật nội bộ",
    hasPhoto: true,
    consentAt: new Date(),
    status: "ELIGIBLE",
    ...more,
  });
  await TutorPhoto.create({
    application: tutor._id,
    contentType: "image/jpeg",
    data: Buffer.from([0xff, 0xd8, 0xff]),
    size: 3,
  });
  return { role: "tutor" as const, records: [String(tutor._id)] };
}
async function makeLearner() {
  const request = await LearnerRequest.create({
    referenceCode: `L-${++count}`,
    fullName: `Học viên ${count}`,
    phone: "0900000001",
    email: `hv${count}@example.com`,
    goal: "ielts",
    currentLevel: "basic",
    format: "online",
    availability: "Tối",
    availabilitySlots: ["weekday_evening"],
    internalNote: "bí mật nội bộ",
    consentAt: new Date(),
  });
  return { role: "learner" as const, records: [String(request._id)] };
}
type Person = { records: string[] };

const connect = async (learner: Person, tutor: Person, more = {}) =>
  String(
    (
      await Connection.create({
        request: learner.records[0],
        tutor: tutor.records[0],
        requestCode: "L",
        tutorCode: "T",
        status: "STARTED",
        statusUpdatedAt: new Date(),
        statusUpdatedBy: "Tester",
        confirmedAt: new Date(Date.now() - HOUR),
        paymentStatus: "PAID",
        paidAt: new Date(Date.now() - HOUR),
        createdBy: "Tester",
        ...more,
      })
    )._id,
  );

/** A class with a marked lesson, one going on now and two later on. */
async function openClass(learner: Person, tutor: Person, more = {}) {
  const connection = await connect(learner, tutor);
  const now = Date.now();
  const row = await StudyClass.create({
    connection,
    request: learner.records[0],
    tutor: tutor.records[0],
    goal: "ielts",
    target: "IELTS 6.5",
    format: "online",
    minutes: 90,
    scale: 9,
    slots: [{ weekday: 2, time: "18:00" }],
    lessons: [
      { at: new Date(now - DAY), status: "absent" },
      { at: new Date(now - HOUR) },
      { at: new Date(now + 2 * DAY) },
      { at: new Date(now + 9 * DAY) },
    ],
    remarks: [
      { at: new Date(now - DAY), improve: "Luyện âm cuối", private: false },
      { at: new Date(now), improve: "chuyện riêng", private: true },
    ],
    open: true,
    createdBy: "Quản trị 1",
    history: [
      { action: "opened", at: new Date(), by: "Quản trị 1", note: "bí mật" },
    ],
    ...more,
  });
  return { id: String(row._id), connection };
}

test("a learner reads only their own classes, without anything private", async () => {
  await withDb(async () => {
    const [tutor, learner, other] = [
      await makeTutor({ reviews: { certificates: { reviewed: true } } }),
      await makeLearner(),
      await makeLearner(),
    ];
    const { id, connection } = await openClass(learner, tutor);
    await openClass(other, tutor, {
      lessons: [{ at: new Date(Date.now() + 5 * DAY) }],
    });

    const portal = await getLearnerPortal(learner);
    assert.deepEqual(
      portal.courses.map((course) => course.id),
      [id],
    );
    const [course] = portal.courses;
    assert.deepEqual(
      course!.room!.remarks.map((remark) => remark.improve),
      ["Luyện âm cuối"],
    );
    assert.equal(course!.tutor?.certificates.length, 1);
    assert.equal(course!.tutor?.contact?.phone, "0900000009");
    assert.doesNotMatch(
      JSON.stringify(portal),
      /bí mật|chuyện riêng|Quản trị|Học viên|hv\d+@/,
    );

    // The contact details follow the payment and the connection.
    await Connection.updateOne(
      { _id: connection },
      { paymentStatus: "UNPAID" },
    );
    assert.equal(
      (await getLearnerPortal(learner)).courses[0]!.tutor?.contact,
      null,
    );
    await Connection.updateOne(
      { _id: connection },
      { paymentStatus: "PAID", status: "DECLINED" },
    );
    const ended = (await getLearnerPortal(learner)).courses[0]!;
    assert.equal(ended.tutor?.contact, null);
    assert.ok(ended.room);

    // Certificates that were not checked are not claimed.
    await TutorApplication.updateOne(
      { _id: tutor.records[0] },
      { "reviews.certificates.reviewed": false },
    );
    const unchecked = (await getLearnerPortal(learner)).courses[0]!.tutor!;
    assert.deepEqual(
      [unchecked.certificates, unchecked.certificatesText],
      [[], ""],
    );

    await assert.rejects(listStudyClasses(tutor));
  });
});

test("running classes come first, then waiting ones, then ended ones", async () => {
  await withDb(async () => {
    const learner = await makeLearner();
    const tutors = [await makeTutor(), await makeTutor(), await makeTutor()];
    const ended = await openClass(learner, tutors[0]!, { open: false });
    const waiting = await connect(learner, tutors[1]!, {
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      paidAt: null,
    });
    await connect(learner, await makeTutor(), {
      status: "INTRODUCED",
      confirmedAt: null,
    });
    const running = await openClass(learner, tutors[2]!);
    const { courses } = await getLearnerPortal(learner);
    assert.deepEqual(
      courses.map((course) => course.id),
      [running.id, waiting, ended.id],
    );
    const [, second] = courses;
    assert.equal(second!.room, null);
    assert.deepEqual([second!.paid, second!.paidAt], [false, null]);
    assert.equal(second!.tutor?.contact, null);
    assert.ok(second!.steps.sent && second!.steps.agreed);
    assert.equal(second!.steps.discussed, null);
  });
});

test("a learner asks for leave and reports an attendance; the tutor answers", async () => {
  await withDb(async () => {
    const [tutor, learner, other] = [
      await makeTutor(),
      await makeLearner(),
      await makeLearner(),
    ];
    const { id } = await openClass(learner, tutor);
    const read = async () => (await listStudyClasses(learner))[0]!.room;
    const status = async (
      action: LearningInput["action"],
      lesson: string,
      who = learner,
    ) => {
      const { revision } = await read();
      const result = await askTutor(who, id, {
        revision,
        input: { action, lesson, text: "Em bận thi" },
      });
      return result.ok ? 200 : result.status;
    };
    const [marked, now, soon, later] = (await read()).lessons.map(
      (lesson) => lesson.id,
    ) as [string, string, string, string];

    // Someone else's class is not there, and a tutor cannot ask at all.
    assert.equal(await status("leave", soon, other), 404);
    await assert.rejects(
      askTutor(tutor, id, {
        revision: 0,
        input: { action: "leave", lesson: soon, text: "x" },
      }),
    );

    assert.equal(await status("leave", soon), 200);
    assert.equal(await status("leave", soon), 422);
    assert.equal(await status("leave", now), 422);
    assert.equal(await status("leave", marked), 422);
    assert.equal(await status("report", marked), 200);
    assert.equal(await status("report", marked), 422);
    assert.equal(await status("report", later), 422);
    assert.equal(await status("leave", "a".repeat(24)), 404);

    // Neither changes the lesson; both are now tasks of the tutor.
    let room = await read();
    assert.deepEqual(
      room.lessons.map((lesson) => lesson.status),
      ["absent", "", "", ""],
    );
    assert.equal(room.revision, 2);
    const own = (await getOwnClass(tutor, id))!.room;
    assert.deepEqual(
      tasksOf(own).map((task) => [task.kind, task.lesson.id]),
      [
        ["report", marked],
        ["leave", soon],
      ],
    );

    const answers = [
      { action: "agree", lesson: soon },
      {
        action: "mark",
        lesson: marked,
        status: "late",
        note: "",
        topic: "",
        remark: "",
        finished: null,
      },
    ] as const;
    for (const input of answers) {
      const { revision } = await read();
      assert.ok((await teach(tutor, id, { revision, input })).ok);
    }
    room = await read();
    assert.equal(room.lessons[2]!.leaveAgreed, true);
    assert.deepEqual(
      [room.lessons[0]!.status, room.lessons[0]!.report],
      ["late", ""],
    );
    // Answered, so it can be questioned again.
    assert.equal(await status("report", marked), 200);

    // An old page never writes over a newer class.
    const input = { action: "leave", lesson: later, text: "x" } as const;
    const stale = await askTutor(learner, id, { revision: 0, input });
    assert.deepEqual(stale.ok || stale.status, 409);
    const { revision } = await read();
    const both = await Promise.all([
      askTutor(learner, id, { revision, input }),
      askTutor(learner, id, { revision, input }),
    ]);
    assert.equal(both.filter((result) => result.ok).length, 1);

    // An ended class can only be read.
    await StudyClass.updateOne({ _id: id }, { open: false });
    assert.equal(await status("report", marked), 404);
    assert.equal((await read()).open, false);
  });
});

test("only a tutor's own learners see the photo", async () => {
  await withDb(async () => {
    const [tutor, learner, other] = [
      await makeTutor(),
      await makeLearner(),
      await makeLearner(),
    ];
    const [id] = tutor.records as [string];
    assert.equal(await readTutorPhoto(learner, id), null);
    const connection = await connect(learner, tutor, {
      status: "INTRODUCED",
      confirmedAt: null,
    });
    assert.equal(await readTutorPhoto(learner, id), null);
    await Connection.updateOne(
      { _id: connection },
      { status: "CONFIRMED", confirmedAt: new Date() },
    );
    assert.equal((await readTutorPhoto(learner, id))?.bytes.length, 3);
    assert.equal(await readTutorPhoto(other, id), null);
    assert.equal(await readTutorPhoto(tutor, id), null);
    assert.equal(await readTutorPhoto(learner, "x"), null);
  });
});

test("a request needs a lesson and a short reason", () => {
  const parse = (input: object) =>
    learningRequestSchema.safeParse({ revision: 0, input }).success;
  const lesson = "a".repeat(24);
  assert.ok(parse({ action: "leave", lesson, text: "Em bận" }));
  for (const input of [
    { action: "leave", lesson, text: "   " },
    { action: "leave", lesson, text: "a".repeat(201) },
    { action: "leave", lesson: "1", text: "Em bận" },
    { action: "mark", lesson, text: "Em bận" },
  ])
    assert.equal(parse(input), false);
});
