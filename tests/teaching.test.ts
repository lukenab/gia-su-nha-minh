import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import type { TeachingInput } from "../src/features/classes/validation.ts";

import { getTutorPortal } from "../src/features/accounts/server/portal.ts";
import {
  changeOwnPhoto,
  changeOwnProfile,
  readOwnPhoto,
} from "../src/features/accounts/server/profile.ts";
import { createAdminActor } from "../src/features/admin-auth/server/actor.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import { StudyClass } from "../src/features/classes/server/model.ts";
import { getClass } from "../src/features/classes/server/service.ts";
import {
  checkTime,
  getOwnClass,
  listOwnClasses,
  teach,
} from "../src/features/classes/server/teaching.ts";
import { addDays, dayOf, timeOf } from "../src/features/classes/timetable.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { answerEditRequest } from "../src/features/tutor-applications/server/edit-requests.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";

const actor = createAdminActor("Tester");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
let count = 0;

async function withDb(run: () => Promise<void>) {
  const mongo = await MongoMemoryServer.create();
  const before = process.env.MONGODB_URI;
  process.env.MONGODB_URI = mongo.getUri("teaching_test");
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
    preferredChannel: "zalo",
    teachingAreas: ["ielts"],
    learnerLevels: ["basic"],
    experience: "one_to_two",
    format: "online",
    availabilitySlots: ["weekday_evening"],
    freeHours: ["2-18:00", "5-18:00"],
    consentAt: new Date(),
    status: "ELIGIBLE",
    ...more,
  });
  return { role: "tutor" as const, records: [String(tutor._id)] };
}
const makeLearner = async () =>
  (
    await LearnerRequest.create({
      referenceCode: `L-${++count}`,
      fullName: `Học viên ${count}`,
      phone: "0900000001",
      email: `hv${count}@example.com`,
      goal: "ielts",
      currentLevel: "basic",
      format: "online",
      availability: "Tối",
      consentAt: new Date(),
    })
  )._id;

/** A class with one lesson yesterday and two later on. */
async function makeClass(
  tutor: { records: string[] },
  request: unknown,
  more: Record<string, unknown> = {},
) {
  const connection = await Connection.create({
    request,
    tutor: tutor.records[0],
    requestCode: "L",
    tutorCode: "T",
    status: "STARTED",
    statusUpdatedAt: new Date(),
    statusUpdatedBy: "Tester",
    confirmedAt: new Date(Date.now() - HOUR),
    paymentStatus: "PAID",
    createdBy: "Tester",
  });
  const now = Date.now();
  const row = await StudyClass.create({
    connection: connection._id,
    request,
    tutor: tutor.records[0],
    goal: "ielts",
    target: "IELTS 6.5",
    format: "online",
    place: "",
    minutes: 90,
    scale: 9,
    slots: [{ weekday: 2, time: "18:00" }],
    lessons: [now - DAY, now + 2 * DAY, now + 9 * DAY].map((at) => ({
      at: new Date(at),
    })),
    open: true,
    createdBy: "Tester",
    ...more,
  });
  return { id: String(row._id), connection: String(connection._id) };
}

test("a tutor runs a class: every change is stored and shown", async () => {
  await withDb(async () => {
    const tutor = await makeTutor();
    const { id } = await makeClass(tutor, await makeLearner());
    const read = async () => (await getOwnClass(tutor, id))!.room;
    const run = async (input: TeachingInput) => {
      const { revision } = await read();
      return teach(tutor, id, { revision, input });
    };
    const good = async (input: TeachingInput) => {
      const result = await run(input);
      assert.ok(result.ok, JSON.stringify(result));
      return read();
    };
    const status = async (input: TeachingInput) => {
      const result = await run(input);
      return result.ok ? 200 : result.status;
    };

    // A class opened before this area existed has none of the new parts.
    let room = await read();
    assert.deepEqual([room.units, room.tests, room.remarks], [[], [], []]);
    const [first, second, third] = room.lessons;

    room = await good({
      action: "unit",
      unit: null,
      name: "Nền tảng",
      goal: "Phát âm",
      from: 1,
      to: 2,
      materials: ["https://example.com/a", "Sách 1"],
      done: false,
    });
    room = await good({
      action: "unit",
      unit: null,
      name: "Luyện nói",
      goal: "Nói",
      from: 3,
      to: 3,
      materials: [],
      done: false,
    });
    const [one, two] = room.units;
    assert.equal(
      await status({
        action: "unit",
        unit: one!.id,
        name: "x",
        goal: "x",
        from: 1,
        to: 99,
        materials: [],
        done: false,
      }),
      422,
    );
    room = await good({ action: "shiftUnit", unit: two!.id, by: -1 });
    assert.deepEqual(
      room.units.map(({ name }) => name),
      ["Luyện nói", "Nền tảng"],
    );
    assert.equal(
      await status({ action: "shiftUnit", unit: two!.id, by: -1 }),
      422,
    );

    room = await good({
      action: "mark",
      lesson: first!.id,
      status: "late",
      note: "Trễ 10 phút",
      topic: "Âm cuối",
      remark: "Luyện thêm",
      finished: one!.id,
    });
    assert.equal(room.lessons[0]!.status, "late");
    assert.equal(room.lessons[0]!.topic, "Âm cuối");
    assert.equal(room.units.find(({ id: u }) => u === one!.id)!.done, true);
    assert.equal(room.remarks[0]!.improve, "Luyện thêm");
    // Not before it starts, and a marked lesson is not moved.
    const mark = {
      action: "mark" as const,
      status: "present" as const,
      note: "",
      topic: "",
      remark: "",
      finished: null,
    };
    assert.equal(await status({ ...mark, lesson: second!.id }), 422);
    assert.equal(
      await status({
        action: "cancel",
        lesson: first!.id,
        plan: "x",
        why: "x",
      }),
      422,
    );

    // Moving: not into the past, not onto another lesson of the class.
    const move = (at: number) => ({
      action: "move" as const,
      lesson: second!.id,
      plan: "Bài 2",
      why: "Bận",
      day: dayOf(at),
      time: timeOf(at),
    });
    assert.equal(await status(move(Date.now() - HOUR)), 422);
    assert.equal(await status(move(third!.at)), 409);
    room = await good(move(Date.now() + 4 * DAY));
    const moved = room.lessons.find(({ id: l }) => l === second!.id)!;
    assert.equal(moved.movedFrom, second!.at);
    assert.equal(moved.why, "Bận");

    // A lesson to make up for one that was missed.
    const add = (at: number, makeupFor: string | null) => ({
      action: "add" as const,
      plan: "Bù",
      makeupFor,
      day: dayOf(at),
      time: timeOf(at),
    });
    assert.equal(await status(add(Date.now() + 6 * DAY, first!.id)), 422);
    await good({ ...mark, lesson: first!.id, status: "absent" });
    room = await good(add(Date.now() + 6 * DAY, first!.id));
    assert.equal(room.lessons.length, 4);
    assert.ok(room.lessons.some(({ makeupFor }) => makeupFor === first!.at));

    // The learner's wishes.
    await StudyClass.updateOne(
      { _id: id, "lessons._id": third!.id },
      { $set: { "lessons.$.leave": "Đi thi" } },
    );
    room = await good({ action: "agree", lesson: third!.id });
    assert.ok(room.lessons.find(({ id: l }) => l === third!.id)!.leaveAgreed);
    assert.equal(await status({ action: "agree", lesson: third!.id }), 422);
    room = await good({
      action: "cancel",
      lesson: third!.id,
      plan: "x",
      why: "Đi thi",
    });
    assert.equal(
      room.lessons.find(({ id: l }) => l === third!.id)!.status,
      "cancelled",
    );

    const score = {
      action: "test" as const,
      test: null,
      name: "Đầu vào",
      day: "2026-12-01",
      scores: [5, 5, 5, 5],
    };
    assert.equal(await status({ ...score, scores: [5, 5, 5, 9.5] }), 422);
    room = await good(score);
    room = await good({
      ...score,
      test: room.tests[0]!.id,
      scores: [6, 6, 6, 6],
    });
    assert.deepEqual(room.tests[0]!.scores, [6, 6, 6, 6]);
    room = await good({
      action: "remark",
      good: "",
      improve: "Nội bộ",
      private: true,
    });
    assert.equal(room.remarks[0]!.private, true);

    assert.equal(
      await status({ action: "place", place: "javascript:alert(1)" }),
      422,
    );
    room = await good({ action: "place", place: "https://example.com/room" });
    assert.equal(room.place, "https://example.com/room");
    room = await good({ action: "removeUnit", unit: one!.id });
    assert.equal(room.units.length, 1);

    // The team reads the same parts, private notes included.
    const seen = (await getClass(actor, id))!.room;
    assert.equal(seen.remarks.filter((remark) => remark.private).length, 1);

    // A page that was opened before the last change saves nothing.
    const old = await teach(tutor, id, {
      revision: 0,
      input: { action: "place", place: "" },
    });
    assert.equal(!old.ok && old.status, 409);
  });
});

test("tutors only reach their own classes, and ended ones only to read", async () => {
  await withDb(async () => {
    const [tutor, other] = [await makeTutor(), await makeTutor()];
    const { id, connection } = await makeClass(tutor, await makeLearner());
    const input: TeachingInput = { action: "place", place: "" };
    const time = { lesson: null, day: "2027-03-01", time: "18:00" };
    assert.equal(await getOwnClass(other, id), null);
    assert.equal(await getOwnClass(tutor, "x"), null);
    assert.deepEqual(await listOwnClasses(other), []);
    assert.equal((await teach(other, id, { revision: 0, input })).ok, false);
    assert.equal((await checkTime(other, id, time)).ok, false);
    await assert.rejects(listOwnClasses({ ...tutor, role: "learner" }));

    // Contact details follow the payment.
    assert.equal(
      (await getOwnClass(tutor, id))!.learner.contact!.phone,
      "0900000001",
    );
    await Connection.updateOne(
      { _id: connection },
      { $set: { paymentStatus: "UNPAID" } },
    );
    assert.equal((await getOwnClass(tutor, id))!.learner.contact, null);

    await StudyClass.updateOne({ _id: id }, { $set: { open: false } });
    assert.equal((await getOwnClass(tutor, id))!.room.open, false);
    const refused = await teach(tutor, id, { revision: 0, input });
    assert.equal(!refused.ok && refused.status, 404);
  });
});

test("a clash with another tutor is refused without saying whose it is", async () => {
  await withDb(async () => {
    const [tutor, other] = [await makeTutor(), await makeTutor()];
    const learner = await makeLearner();
    const { id } = await makeClass(tutor, learner);
    const at = Date.now() + 5 * DAY;
    await makeClass(other, learner, { lessons: [{ at: new Date(at) }] });
    const when = { day: dayOf(at), time: timeOf(at) };

    const asked = await checkTime(tutor, id, { lesson: null, ...when });
    assert.ok(asked.ok);
    assert.deepEqual(asked.data.clash, { own: false, travel: false });
    assert.doesNotMatch(JSON.stringify(asked), /Gia sư/);
    assert.ok(asked.data.near.length > 0);
    const refused = await teach(tutor, id, {
      revision: 0,
      input: { action: "add", plan: "", makeupFor: null, ...when },
    });
    assert.equal(!refused.ok && refused.status, 409);

    // Their own other lesson is named.
    const { id: mine } = await makeClass(tutor, await makeLearner(), {
      lessons: [{ at: new Date(at + 3 * DAY) }],
    });
    assert.ok(mine);
    const own = await checkTime(tutor, id, {
      lesson: null,
      day: addDays(when.day, 3),
      time: when.time,
    });
    assert.ok(own.ok && own.data.clash?.own);
    assert.match(own.data.clash.learner, /Học viên/);
  });
});

test("two lessons put on the same time at once never both stay", async () => {
  await withDb(async () => {
    const tutor = await makeTutor();
    const [a, b] = [
      await makeClass(tutor, await makeLearner()),
      await makeClass(tutor, await makeLearner(), {
        lessons: [{ at: new Date(Date.now() + 20 * DAY) }],
      }),
    ];
    const at = Date.now() + 5 * DAY;
    const input: TeachingInput = {
      action: "add",
      plan: "",
      makeupFor: null,
      day: dayOf(at),
      time: timeOf(at),
    };
    await Promise.all(
      [a, b].map(({ id }) => teach(tutor, id, { revision: 0, input })),
    );
    const rooms = await listOwnClasses(tutor);
    const added = rooms
      .flatMap(({ lessons }) => lessons)
      .filter((lesson) => dayOf(lesson.at) === input.day);
    assert.ok(added.length <= 1);
  });
});

test("a tutor edits their introduction and asks for the rest", async () => {
  await withDb(async () => {
    const tutor = await makeTutor();
    const id = tutor.records[0]!;
    const intro = {
      action: "intro" as const,
      headline: "Dạy giao tiếp",
      bio: "Năm năm kinh nghiệm",
    };
    assert.ok((await changeOwnProfile(tutor, intro)).ok);
    assert.ok(
      (
        await changeOwnProfile(tutor, {
          action: "teaching",
          format: "either",
          area: "Ninh Kiều",
          fee: 120_000,
        })
      ).ok,
    );
    let portal = (await getTutorPortal(tutor))!;
    assert.equal(portal.headline, "Dạy giao tiếp");
    assert.equal(portal.teaching.fee, 120_000);

    const ask = (field: "levels" | "certificates") =>
      changeOwnProfile(tutor, { action: "request", field, text: "Thêm B2" });
    assert.ok((await ask("levels")).ok);
    assert.ok((await ask("certificates")).ok);
    portal = (await getTutorPortal(tutor))!;
    assert.deepEqual(portal.levels, ["basic"]);
    const [levels, certificate] = portal.requests;

    // The team applies one and declines the other, each only once.
    const wrong = await answerEditRequest(
      id,
      {
        request: levels!.id,
        change: { field: "experience", experience: "one_to_two" },
      },
      actor,
    );
    assert.equal(wrong.ok, false);
    const answer = {
      request: certificate!.id,
      change: {
        field: "certificates" as const,
        certificate: {
          type: "ielts" as const,
          name: "",
          score: "7.5",
          year: 2025,
        },
      },
    };
    assert.ok((await answerEditRequest(id, answer, actor)).ok);
    assert.equal((await answerEditRequest(id, answer, actor)).ok, false);
    assert.ok(
      (
        await answerEditRequest(
          id,
          { request: levels!.id, change: null },
          actor,
        )
      ).ok,
    );
    portal = (await getTutorPortal(tutor))!;
    assert.deepEqual(portal.requests, []);
    assert.equal(portal.certificates[0]!.score, "7.5");
    assert.deepEqual(portal.levels, ["basic"]);

    for (let i = 0; i < 10; i++) assert.ok((await ask("levels")).ok);
    const full = await ask("levels");
    assert.equal(!full.ok && full.status, 422);

    // The photo: a real JPEG only, and only for its owner.
    assert.equal(await readOwnPhoto(tutor), null);
    assert.equal(
      (await changeOwnPhoto(tutor, "data:image/jpeg;base64,AAAA")).ok,
      false,
    );
    const jpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.alloc(64),
      Buffer.from([0xff, 0xd9]),
    ]).toString("base64");
    assert.ok(
      (await changeOwnPhoto(tutor, `data:image/jpeg;base64,${jpeg}`)).ok,
    );
    assert.equal((await readOwnPhoto(tutor))!.contentType, "image/jpeg");
    assert.equal(await readOwnPhoto(await makeTutor()), null);

    // Nothing changes once the profile is not approved any more.
    await TutorApplication.updateOne(
      { _id: id },
      { $set: { status: "INELIGIBLE" } },
    );
    const locked = await changeOwnProfile(tutor, intro);
    assert.equal(!locked.ok && locked.status, 409);
  });
});
