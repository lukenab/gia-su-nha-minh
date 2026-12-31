import assert from "node:assert/strict";
import test from "node:test";

import {
  attendanceRate,
  attendanceReport,
  classWarnings,
  plannedCount,
  type LessonState,
} from "../src/features/classes/progress.ts";
import {
  HOUR_KEYS,
  START_TIMES,
  dayOf,
  findClash,
  hourKey,
  lessonAt,
  lessonSeries,
  skippedHolidays,
  suggestTimetables,
  timeOf,
  usedHours,
  weekdayOf,
  wideSlots,
  type BusyLesson,
} from "../src/features/classes/timetable.ts";

const busy = (day: string, time: string, more = {}): BusyLesson => ({
  at: lessonAt(day, time),
  minutes: 90,
  online: true,
  tutor: true,
  learner: false,
  tutorName: "Gia sư 02",
  learnerName: "Học viên 07",
  ...more,
});
const base = {
  tutorHours: ["2-18:00", "5-18:00", "4-19:45"],
  learnerHours: ["2-18:00", "5-18:00", "6-08:00"],
  busy: [] as BusyLesson[],
  holidays: [],
  perWeek: 2,
  minutes: 90,
  count: 4,
  from: "2027-01-04",
  online: true,
};

test("lesson times are Vietnam times whatever the server's time zone", () => {
  const at = lessonAt("2027-01-05", "18:00");
  assert.equal(new Date(at).toISOString(), "2027-01-05T11:00:00.000Z");
  assert.equal(dayOf(at), "2027-01-05");
  // 05:00 in Vietnam is still the day before in UTC.
  assert.equal(dayOf(lessonAt("2027-01-05", "05:00")), "2027-01-05");
  assert.equal(timeOf(at), "18:00");
  assert.equal(weekdayOf("2027-01-05"), 2);
});

test("a series skips holidays and keeps the number of lessons", () => {
  const tet = { name: "Nghỉ Tết", from: "2027-02-05", to: "2027-02-11" };
  const slots = [
    { weekday: 2, time: "18:00" },
    { weekday: 5, time: "18:00" },
  ];
  const lessons = lessonSeries(slots, 4, "2027-02-01", [tet]);
  assert.deepEqual(lessons.map(dayOf), [
    "2027-02-02",
    "2027-02-12",
    "2027-02-16",
    "2027-02-19",
  ]);
  assert.deepEqual(skippedHolidays(lessons, [tet]), ["Nghỉ Tết"]);
  assert.deepEqual(skippedHolidays(lessons.slice(1), [tet]), []);
});

test("clashes: overlap, back to back online, travel in person", () => {
  const taken = [busy("2027-01-05", "18:00")];
  const at = (time: string) => lessonAt("2027-01-05", time);
  assert.equal(findClash(taken, at("19:00"), 90, true)?.travel, false);
  assert.equal(findClash(taken, at("19:30"), 90, true), null);
  assert.equal(findClash(taken, at("16:30"), 90, true), null);
  // One of the two in person: 30 minutes on both sides.
  assert.equal(findClash(taken, at("19:45"), 90, false)?.travel, true);
  assert.equal(findClash(taken, at("20:00"), 90, false), null);
  assert.equal(findClash(taken, at("16:15"), 90, false)?.travel, true);
  assert.equal(findClash(taken, at("16:00"), 90, false), null);
  // The same pair is already together.
  const own = [busy("2027-01-05", "18:00", { learner: true, online: false })];
  assert.equal(findClash(own, at("19:30"), 90, false), null);
  const learner = [
    busy("2027-01-05", "18:00", { tutor: false, learner: true }),
  ];
  assert.equal(findClash(learner, at("18:00"), 60, true)?.side, "learner");
});

test("suggestions use hours free for both and explain the others", () => {
  const free = suggestTimetables(base);
  assert.equal(free.suggestions.length, 1);
  assert.deepEqual(free.suggestions[0]!.slots.map(hourKey), [
    "2-18:00",
    "5-18:00",
  ]);
  assert.deepEqual(
    free.excluded.map((item) => [item.reason, hourKey(item.slot)]),
    [
      ["learner", "4-19:45"],
      ["tutor", "6-08:00"],
    ],
  );
  const taken = suggestTimetables({
    ...base,
    busy: [busy("2027-01-08", "18:00")],
  });
  assert.equal(taken.suggestions.length, 0);
  assert.equal(
    taken.excluded.find((x) => x.reason === "clash")?.slot.weekday,
    5,
  );
});

test("the same hour and evenly spread days come first", () => {
  const { suggestions } = suggestTimetables({
    ...base,
    tutorHours: HOUR_KEYS,
    learnerHours: ["1-18:00", "2-18:00", "4-18:00", "4-19:45"],
  });
  assert.deepEqual(
    suggestions.map((s) => s.slots.map(hourKey).join()),
    ["1-18:00,4-18:00", "2-18:00,4-18:00", "1-18:00,4-19:45"],
  );
});

test("no suggested timetable ever clashes (random cases)", () => {
  // A fixed seed, so a failure can be repeated.
  let seed = 20261231;
  const random = (max: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % max;
  };
  let offered = 0;
  for (let round = 0; round < 300; round++) {
    const some = (share: number) => HOUR_KEYS.filter(() => random(100) < share);
    const holidays = random(2)
      ? [{ name: "Nghỉ", from: "2027-01-20", to: "2027-01-26" }]
      : [];
    const lessons = Array.from({ length: random(30) }, () =>
      busy(
        dayOf(lessonAt("2027-01-04", "12:00") + random(60) * 864e5),
        random(3) ? START_TIMES[random(6)]! : `${10 + random(10)}:30`,
        {
          minutes: random(2) ? 60 : 90,
          online: random(2) === 0,
          tutor: random(2) === 0,
          learner: true,
        },
      ),
    );
    const wanted = {
      ...base,
      tutorHours: some(50),
      learnerHours: some(50),
      busy: lessons,
      holidays,
      perWeek: 1 + random(3),
      minutes: random(2) ? 60 : 90,
      count: 1 + random(24),
      online: random(2) === 0,
    };
    for (const { slots, lessons: planned } of suggestTimetables(wanted)
      .suggestions) {
      offered++;
      assert.equal(planned.length, wanted.count);
      assert.equal(new Set(slots.map((s) => s.weekday)).size, wanted.perWeek);
      for (const slot of slots) {
        assert.ok(wanted.tutorHours.includes(hourKey(slot)));
        assert.ok(wanted.learnerHours.includes(hourKey(slot)));
      }
      for (const at of planned) {
        assert.ok(
          !holidays.some((h) => dayOf(at) >= h.from && dayOf(at) <= h.to),
        );
        // Checked again without the engine's own function.
        for (const other of lessons) {
          const together = other.tutor && other.learner;
          const gap =
            together || (wanted.online && other.online) ? 0 : 30 * 60_000;
          assert.ok(
            at >= other.at + other.minutes * 60_000 + gap ||
              at + wanted.minutes * 60_000 + gap <= other.at,
          );
        }
      }
    }
  }
  assert.ok(offered > 200, `only ${offered} timetables checked`);
});

test("the grid gives the wider time slots and marks used hours", () => {
  assert.deepEqual(wideSlots(["2-18:00", "0-08:00", "6-15:15"]), [
    "weekday_evening",
    "weekend_morning",
    "weekend_afternoon",
  ]);
  assert.deepEqual(wideSlots([]), []);
  // 19:00–20:30 takes part of two cells.
  assert.deepEqual(
    usedHours([{ at: lessonAt("2027-01-05", "19:00"), minutes: 90 }]),
    ["2-18:00", "2-19:45"],
  );
});

test("progress, attendance and warnings of a class", () => {
  const now = lessonAt("2027-01-20", "12:00");
  const lesson = (day: string, status: LessonState["status"]) => ({
    at: lessonAt(day, "18:00"),
    status,
  });
  const lessons = [
    lesson("2027-01-05", "present"),
    lesson("2027-01-08", "cancelled"),
    lesson("2027-01-12", "absent"),
    lesson("2027-01-15", "absent"),
    lesson("2027-01-19", ""),
    lesson("2027-01-22", ""),
  ];
  assert.equal(plannedCount(lessons), 5);
  assert.equal(attendanceRate(lessons), 33);
  assert.equal(attendanceRate([]), null);
  assert.deepEqual(classWarnings(lessons, 90, now), [
    { kind: "absentTwice" },
    { kind: "unmarked", count: 1 },
  ]);
  assert.deepEqual(classWarnings(lessons.slice(-1), 90, now), []);

  // Only marked lessons inside the period count; the lowest class is first.
  const good = {
    lessons: [
      lesson("2027-01-02", "absent"),
      lesson("2027-01-13", "late"),
      lesson("2027-01-14", "excused"),
      lesson("2027-01-15", "present"),
    ],
  };
  const report = attendanceReport(
    [good, { lessons }, { lessons: [lesson("2027-01-19", "")] }],
    {
      start: new Date(lessonAt("2027-01-05", "00:00")),
      end: new Date(now),
    },
  );
  assert.equal(report.held, 6);
  assert.equal(report.rate, 50);
  assert.deepEqual(report.counts, {
    present: 2,
    late: 1,
    excused: 1,
    absent: 2,
  });
  assert.deepEqual(
    report.rows.map(({ rate, held }) => [rate, held]),
    [
      [33, 3],
      [67, 3],
    ],
  );
  assert.equal(
    attendanceReport([], { start: new Date(), end: new Date() }).rate,
    null,
  );
});
