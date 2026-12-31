"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { sendAdminJson } from "@/features/admin/components/api-client";
import { Toast } from "@/features/admin/components/toast";
import { useT } from "@/features/admin/i18n/client";

import type { Room, RoomLesson } from "../room";

import { contentOf } from "../room";
import { shortTime } from "../text";
import { timeOf } from "../timetable";
import { MAX_ASK_LENGTH, type LearningInput } from "../validation";
import { Field, FormModal, modalStyles as modal } from "./modal";

type Action = LearningInput["action"];

/**
 * What a learner asks the tutor about a lesson. `open` shows the form;
 * `forms` belongs at the end of the page.
 */
export function useAskForms(room: Room) {
  const { teaching, learning } = useT();
  const router = useRouter();
  const [opened, setOpened] = useState<{
    action: Action;
    lesson: RoomLesson;
  }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  /** Newest version of the class, until the page has loaded it as well. */
  const newest = useRef({ room: "", revision: 0 });

  async function send(input: LearningInput) {
    setBusy(true);
    setError("");
    const known = newest.current.room === room.id ? newest.current.revision : 0;
    const result = await sendAdminJson(
      `/api/account/classes/${room.id}/requests`,
      "POST",
      { revision: Math.max(room.revision, known), input },
    );
    setBusy(false);
    if (result.ok) {
      newest.current = {
        room: room.id,
        revision: Number(result.data.revision),
      };
      setOpened(undefined);
      setToast(learning[input.action].sent);
      router.refresh();
      return;
    }
    const { errors } = teaching;
    // 422: the lesson has started or was changed since the page was read.
    const stale = [404, 409, 422].includes(result.status);
    setError(
      stale
        ? errors.stale
        : result.status === 400
          ? errors.invalid
          : result.status === 0
            ? errors.offline
            : errors.failed,
    );
    if (stale) router.refresh();
  }

  return {
    open(action: Action, lesson: RoomLesson) {
      setError("");
      setToast("");
      setOpened({ action, lesson });
    },
    forms: (
      <>
        {opened && (
          <AskForm
            {...opened}
            room={room}
            busy={busy}
            error={error}
            onSend={(input) => void send(input)}
            onClose={() => setOpened(undefined)}
          />
        )}
        {toast && (
          <Toast key={toast} message={toast} onDismiss={() => setToast("")} />
        )}
      </>
    ),
  };
}

function AskForm({
  action,
  lesson,
  room,
  busy,
  error,
  onSend,
  onClose,
}: {
  action: Action;
  lesson: RoomLesson;
  room: Room;
  busy: boolean;
  error: string;
  onSend: (input: LearningInput) => void;
  onClose: () => void;
}) {
  const { classes, teaching, learning } = useT();
  const [text, setText] = useState("");
  const { status } = lesson;
  return (
    <FormModal
      title={learning[action].title(lesson.number)}
      description={
        <>
          {contentOf(room, lesson) || teaching.lessons.noContent}
          <br />
          {shortTime(lesson.at, classes)}–
          {timeOf(lesson.at + room.minutes * 60_000)}
        </>
      }
      submitLabel={learning[action].send}
      busy={busy}
      error={error}
      onSubmit={() => onSend({ action, lesson: lesson.id, text })}
      onClose={onClose}
    >
      {action === "report" && status && (
        <p className={modal.notice}>
          <strong>{learning.report.recorded}</strong>{" "}
          {classes.detail.status[status]}
        </p>
      )}
      <Field
        label={
          action === "leave" ? learning.leave.reason : learning.report.text
        }
        hint={learning[action].hint}
      >
        <textarea
          required
          maxLength={MAX_ASK_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>
    </FormModal>
  );
}
