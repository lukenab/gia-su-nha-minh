import assert from "node:assert/strict";
import test from "node:test";

import {
  hasContact,
  photoSchema,
  profileSchema,
} from "../src/features/accounts/profile.ts";
import { adminMessages } from "../src/features/admin/i18n/messages/index.ts";
import {
  averageOf,
  canMark,
  contentOf,
  isPast,
  nextLesson,
  targetBand,
  tasksOf,
  type Room,
  type RoomLesson,
} from "../src/features/classes/room.ts";
import { lessonAt, nearestTimes } from "../src/features/classes/timetable.ts";
import { teachingSchema } from "../src/features/classes/validation.ts";

const HOUR = 3_600_000;
const now = lessonAt("2027-01-05", "20:00"); // a Tuesday
const lesson = (id: number, at: number, more = {}): RoomLesson => ({
  id: String(id).padStart(24, "0"),
  number: id,
  at,
  status: "",
  plan: "",
  topic: "",
  why: "",
  note: "",
  movedFrom: null,
  makeupFor: null,
  leave: "",
  leaveAgreed: false,
  report: "",
  ...more,
});
const room = (more: Partial<Room> = {}): Room => ({
  id: "1".repeat(24),
  revision: 0,
  readAt: now,
  open: true,
  learner: "Học viên",
  goal: "ielts",
  target: "IELTS 6.5",
  format: "online",
  place: "",
  minutes: 90,
  scale: 9,
  slots: [],
  lessons: [],
  units: [],
  tests: [],
  remarks: [],
  ...more,
});

test("a lesson can be marked once it starts and is a task once it is over", () => {
  const running = lesson(1, now - HOUR);
  const over = lesson(2, now - 2 * HOUR);
  const coming = lesson(3, now + HOUR);
  assert.ok(canMark(running, now) && !isPast(running, room()));
  assert.ok(!canMark(coming, now));
  const item = room({ lessons: [over, running, coming] });
  assert.equal(nextLesson(item), running);
  assert.deepEqual(
    tasksOf(item).map(({ kind, lesson: { id } }) => [kind, id]),
    [["mark", over.id]],
  );
});

test("requests to be excused and reports are tasks until they are answered", () => {
  const asks = lesson(1, now + HOUR, { leave: "Bận" });
  const wrong = lesson(2, now - 9 * HOUR, { status: "absent", report: "Có" });
  const lessons = [asks, wrong];
  assert.deepEqual(
    tasksOf(room({ lessons })).map(({ kind }) => kind),
    ["leave", "report"],
  );
  assert.deepEqual(tasksOf(room({ lessons, open: false })), []);
  asks.leaveAgreed = true;
  assert.equal(tasksOf(room({ lessons })).length, 1);
});

test("the content of a lesson: taught, planned, then the unit", () => {
  const unit = {
    id: "u",
    name: "Từ vựng",
    goal: "",
    from: 1,
    to: 2,
    materials: [],
    done: false,
  };
  const item = room({ units: [unit] });
  assert.equal(contentOf(item, lesson(3, now)), "");
  assert.equal(contentOf(item, lesson(2, now)), "Từ vựng");
  assert.equal(contentOf(item, lesson(2, now, { plan: "Ôn" })), "Ôn");
  assert.equal(
    contentOf(item, lesson(2, now, { plan: "Ôn", topic: "Đã học" })),
    "Đã học",
  );
});

test("totals follow IELTS rounding; only a band is a numeric target", () => {
  assert.equal(averageOf([6.5, 6.5, 5, 7], 9), 6.5); // 6.25
  assert.equal(averageOf([6.5, 6.5, 5.5, 6], 9), 6); // 6.125
  assert.equal(averageOf([4, 3.5, 4, 4], 9), 4); // 3.875
  assert.equal(averageOf([7, 8, 7, 7], 10), 7.3);
  assert.equal(targetBand({ target: "IELTS 6.5", scale: 9 }), 6.5);
  assert.equal(targetBand({ target: "IELTS 7,0", scale: 9 }), 7);
  assert.equal(targetBand({ target: "Nói tự tin", scale: 9 }), null);
  assert.equal(targetBand({ target: "TOEIC 650", scale: 9 }), null);
  assert.equal(targetBand({ target: "8", scale: 10 }), null);
});

test("offered times are free for both, near the wanted time and not in holidays", () => {
  const wanted = lessonAt("2027-01-08", "18:00");
  const options = {
    tutorHours: ["2-18:00", "5-18:00", "5-19:45"],
    learnerHours: ["2-18:00", "5-18:00"],
    holidays: [{ id: "h", name: "Nghỉ", from: "2027-01-12", to: "2027-01-12" }],
    minutes: 90,
    online: true,
    wanted,
    now,
  };
  const busy = [
    {
      at: wanted,
      minutes: 90,
      online: true,
      tutor: true,
      learner: false,
      tutorName: "",
      learnerName: "",
    },
  ];
  const times = nearestTimes({ busy, ...options });
  assert.equal(times.length, 3);
  assert.ok(!times.includes(wanted));
  assert.ok(!times.includes(lessonAt("2027-01-12", "18:00")));
  assert.ok(times.includes(lessonAt("2027-01-15", "18:00")));
  assert.deepEqual(nearestTimes({ busy, ...options, tutorHours: [] }), []);
});

test("changes of a class are checked before they reach the database", () => {
  const id = "a".repeat(24);
  const ok = (value: object) => teachingSchema.safeParse(value).success;
  const mark = {
    action: "mark",
    lesson: id,
    status: "present",
    note: "",
    topic: "Bài 1",
    remark: "",
    finished: null,
  };
  assert.ok(ok(mark));
  assert.ok(!ok({ ...mark, status: "cancelled" }));
  assert.ok(!ok({ ...mark, lesson: "x" }));
  const move = {
    action: "move",
    lesson: id,
    plan: "Bài 2",
    day: "2027-01-08",
    time: "18:00",
    why: "Bận",
  };
  assert.ok(ok(move));
  assert.ok(!ok({ ...move, why: " " }));
  assert.ok(!ok({ ...move, day: "2027-02-31" }));
  assert.ok(!ok({ ...move, time: "25:00" }));
  const unit = {
    action: "unit",
    unit: null,
    name: "A",
    goal: "B",
    from: 1,
    to: 4,
    materials: [],
    done: false,
  };
  assert.ok(ok(unit));
  assert.ok(!ok({ ...unit, from: 5 }));
  const score = {
    action: "test",
    test: null,
    name: "Đầu vào",
    day: "2026-12-01",
    scores: [5, 5.5, 6, 6],
  };
  assert.ok(ok(score));
  assert.ok(!ok({ ...score, scores: [5, 5.2, 6, 6] }));
  assert.ok(!ok({ ...score, scores: [5, 5, 6] }));
  assert.ok(!ok({ action: "end", lesson: id }));
});

test("a public introduction carries no way to reach the tutor", () => {
  for (const text of [
    "Gọi 0900 000 002",
    "0900.000.002",
    "+84900000002",
    "a@example.com",
    "https://example.com",
    "facebook.com/x",
  ])
    assert.ok(hasContact(text), text);
  for (const text of [
    "IELTS 7.5, dạy từ 2019 đến 2026",
    "Học phí 200.000 đồng",
    "",
  ])
    assert.ok(!hasContact(text), text);
  const intro = { action: "intro", headline: "Dạy giao tiếp", bio: "" };
  assert.ok(profileSchema.safeParse(intro).success);
  assert.ok(
    !profileSchema.safeParse({ ...intro, bio: "Zalo 0900000002" }).success,
  );
  const terms = { action: "teaching", format: "online", area: "", fee: 50_000 };
  assert.ok(profileSchema.safeParse(terms).success);
  assert.ok(
    !profileSchema.safeParse({ ...terms, format: "in_person" }).success,
  );
  assert.ok(!profileSchema.safeParse({ ...terms, fee: 10 }).success);
  assert.ok(
    !photoSchema.safeParse({ photo: "data:image/png;base64,AA" }).success,
  );
});

test("tutor pages never speak of the team or promise automatic matching", () => {
  const texts = (value: unknown): string[] =>
    typeof value === "function"
      ? [String(value)]
      : value && typeof value === "object"
        ? Object.values(value).flatMap(texts)
        : [String(value)];
  for (const locale of ["vi", "en"] as const)
    for (const text of texts(adminMessages[locale].teaching))
      assert.doesNotMatch(text, /tự động|automatic|nhóm|\bteam\b|quản trị/i);
});
