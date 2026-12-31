import "server-only";
import mongoose, { Schema } from "mongoose";

import { lessonStatuses } from "../progress.ts";
import { CLASS_FORMATS, LESSON_MINUTES } from "../validation.ts";

const lesson = new Schema({
  at: { type: Date, required: true },
  status: { type: String, enum: lessonStatuses, default: "" },
  topic: { type: String, default: "" },
});

const historyEntry = new Schema(
  {
    action: { type: String, enum: ["opened", "ended"], required: true },
    at: { type: Date, required: true },
    by: { type: String, required: true },
    note: { type: String, default: "" },
  },
  { _id: false },
);

/** A lesson as the database returns it. */
export type LessonRow = {
  _id: unknown;
  at: Date;
  status?: string | null;
  topic?: string | null;
};

/*
 * One learner studying with one tutor, opened from a connection whose fee is
 * recorded. Names and contact details stay in the request and application.
 */
const classSchema = new Schema(
  {
    connection: { type: Schema.Types.ObjectId, required: true },
    request: { type: Schema.Types.ObjectId, required: true, index: true },
    tutor: { type: Schema.Types.ObjectId, required: true, index: true },
    /** False once ended: the hours are free again and nothing changes. */
    open: { type: Boolean, default: true, index: true },
    goal: { type: String, required: true },
    target: { type: String, required: true },
    format: { type: String, enum: CLASS_FORMATS, required: true },
    place: { type: String, default: "" },
    minutes: { type: Number, enum: LESSON_MINUTES, required: true },
    /** The weekly timetable it was opened with. */
    slots: {
      type: [new Schema({ weekday: Number, time: String }, { _id: false })],
      required: true,
    },
    /** Scores are out of 9 for IELTS, as in the test, otherwise out of 10. */
    scale: { type: Number, enum: [9, 10], required: true },
    lessons: { type: [lesson], required: true },
    endedAt: { type: Date, default: null },
    endReason: { type: String, default: "" },
    revision: { type: Number, default: 0 },
    createdBy: { type: String, required: true },
    history: { type: [historyEntry], default: [] },
  },
  { timestamps: true, collection: "classes" },
);

// Repeated clicks cannot open two classes for the same connection.
classSchema.index(
  { connection: 1 },
  { unique: true, partialFilterExpression: { open: true } },
);

export const StudyClass =
  mongoose.models.StudyClass || mongoose.model("StudyClass", classSchema);

/** Days without lessons, as yyyy-mm-dd in Vietnam. */
const holidaySchema = new Schema(
  {
    name: { type: String, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    createdBy: { type: String, required: true },
  },
  { timestamps: true, collection: "holidays" },
);

export const HolidayRecord =
  mongoose.models.Holiday || mongoose.model("Holiday", holidaySchema);
