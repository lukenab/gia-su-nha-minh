"use client";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { labelOf } from "@/shared/lib/options";

import type { Room } from "../room";

import { scheduleText } from "../text";
import classStyles from "./classes.module.css";
import { useAskForms } from "./learner-forms";
import {
  AttendancePanel,
  LessonsPanel,
  RemarksPanel,
  ScoresPanel,
  SyllabusPanel,
} from "./room-parts";

type Props = { room: Room; tutor: string };

/** "IELTS", in the language of the page. */
function useGoal(room: Room) {
  return labelOf(optionLabels(useAdminLocale()).goal, room.goal);
}

/** Said on every page of a class that can only be read. */
function Ended({ room }: { room: Room }) {
  const t = useT().teaching.room;
  return room.open ? null : <span className={classStyles.tag}>{t.ended}</span>;
}

/** Lessons with their attendance, and what can be asked about them. */
export function LearnerSchedule({ room, tutor }: Props) {
  const { classes, learning } = useT();
  const { open, forms } = useAskForms(room);
  return (
    <>
      <PageHeader
        title={learning.nav.schedule}
        description={
          <span className={tutorStyles.meta}>
            <span>{useGoal(room)}</span>
            <span>{scheduleText(room.slots, room.minutes, classes)}</span>
            {tutor && <span>{tutor}</span>}
          </span>
        }
        actions={<Ended room={room} />}
      />
      <AttendancePanel room={room} />
      <LessonsPanel
        // Another class starts with its own filter.
        key={room.id}
        room={room}
        learner={{ onAsk: room.open ? open : undefined }}
      />
      {forms}
    </>
  );
}

export function LearnerSyllabus({ room, tutor }: Props) {
  const { learning } = useT();
  return (
    <>
      <PageHeader
        title={learning.nav.syllabus}
        description={learning.with(useGoal(room), tutor)}
        actions={<Ended room={room} />}
      />
      <SyllabusPanel room={room} />
    </>
  );
}

export function LearnerResults({ room }: { room: Room }) {
  const { learning } = useT();
  return (
    <>
      <PageHeader
        title={learning.nav.results}
        description={learning.target(useGoal(room), room.target)}
        actions={<Ended room={room} />}
      />
      <ScoresPanel room={room} />
      <RemarksPanel room={room} learner />
    </>
  );
}
