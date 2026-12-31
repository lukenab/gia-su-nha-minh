"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { EditField } from "@/features/accounts/profile";
import type { EditChange } from "@/features/tutor-applications/edit-request";

import {
  Confirm,
  Field,
  FormModal,
  modalStyles as modal,
} from "@/features/classes/components/modal";
import { RoomPanel } from "@/features/classes/components/room-parts";
import styles from "@/features/classes/components/room.module.css";
import { formatDateTime } from "@/shared/lib/format";

import { useAdminLocale, useT } from "../i18n/client";
import { optionLabels } from "../i18n/format";
import { sendAdminJson } from "./api-client";
import { Toast } from "./toast";

export type EditRequestView = {
  id: string;
  field: EditField;
  text: string;
  at: string;
};
/** What the profile says now, as the start of the form. */
export type EditableProfile = {
  areas: string[];
  other: string;
  levels: string[];
  experience: string;
  education: string;
  school: string;
  major: string;
};

/** What a tutor asked to change, each with a form that applies it. */
export function TutorEditRequests({
  id,
  requests,
  profile,
}: {
  id: string;
  requests: EditRequestView[];
  profile: EditableProfile;
}) {
  const t = useT().tutors.edits;
  const { teaching } = useT();
  const router = useRouter();
  const [opened, setOpened] = useState<EditRequestView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function answer(change: EditChange | null) {
    if (!opened) return;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(
      `/api/admin/tutors/${id}/edits`,
      "PATCH",
      { request: opened.id, change },
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.status === 409 ? t.stale : t.failed);
      return;
    }
    setOpened(undefined);
    setToast(change ? t.applied : t.declined);
    router.refresh();
  }

  return (
    <>
      {/* Stays mounted without requests, so the last toast is still shown. */}
      {requests.length > 0 && (
        <RoomPanel title={t.section} about={t.about}>
          <ul className={styles.rows}>
            {requests.map((request) => (
              <li key={request.id}>
                <span className={styles.copy}>
                  <strong>{teaching.profile.ask.fields[request.field]}</strong>
                  <span>{request.text}</span>
                  <small>{formatDateTime(request.at)}</small>
                </span>
                <button
                  type="button"
                  className={`${styles.button} ${styles.small}`}
                  onClick={() => {
                    setError("");
                    setOpened(request);
                  }}
                >
                  {t.open}
                </button>
              </li>
            ))}
          </ul>
        </RoomPanel>
      )}
      {opened && (
        <AnswerForm
          key={opened.id}
          request={opened}
          profile={profile}
          busy={busy}
          error={error}
          onAnswer={(change) => void answer(change)}
          onClose={() => setOpened(undefined)}
        />
      )}
      {toast && (
        <Toast key={toast} message={toast} onDismiss={() => setToast("")} />
      )}
    </>
  );
}

function AnswerForm({
  request,
  profile,
  busy,
  error,
  onAnswer,
  onClose,
}: {
  request: EditRequestView;
  profile: EditableProfile;
  busy: boolean;
  error: string;
  onAnswer: (change: EditChange | null) => void;
  onClose: () => void;
}) {
  const t = useT().tutors.edits;
  const { teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const [values, setValues] = useState(profile);
  const [certificate, setCertificate] = useState({
    type: "",
    name: "",
    score: "",
    year: "",
  });
  const [declining, setDeclining] = useState(false);
  const [empty, setEmpty] = useState(false);
  const { field } = request;

  function submit() {
    const { areas, other, levels, experience, education, school, major } =
      values;
    if (
      (field === "areas" && !areas.length) ||
      (field === "levels" && !levels.length)
    ) {
      setEmpty(true);
      return;
    }
    // The server checks every value again.
    onAnswer(
      (field === "areas"
        ? { field, areas, other }
        : field === "levels"
          ? { field, levels }
          : field === "experience"
            ? { field, experience }
            : field === "education"
              ? { field, education, school, major }
              : {
                  field,
                  certificate: {
                    ...certificate,
                    year: certificate.year ? Number(certificate.year) : null,
                  },
                }) as EditChange,
    );
  }
  const text = (
    key: "other" | "school" | "major",
    label: string,
    max: number,
  ) => (
    <Field label={label}>
      <input
        type="text"
        required={key !== "major"}
        minLength={2}
        maxLength={max}
        value={values[key]}
        onChange={(event) =>
          setValues({ ...values, [key]: event.target.value })
        }
      />
    </Field>
  );
  const choices = (
    key: "areas" | "levels",
    options: Record<string, string>,
  ) => (
    <fieldset>
      <legend className={modal.legend}>
        {teaching.profile.ask.fields[key]}
      </legend>
      <div className={modal.options}>
        {Object.entries(options).map(([value, label]) => (
          <label key={value} className={modal.option}>
            <input
              type="checkbox"
              checked={values[key].includes(value)}
              onChange={() => {
                setEmpty(false);
                setValues({
                  ...values,
                  [key]: values[key].includes(value)
                    ? values[key].filter((item) => item !== value)
                    : [...values[key], value],
                });
              }}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const select = (
    label: string,
    options: Record<string, string>,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <Field label={label}>
      <select
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>
          {t.choose}
        </option>
        {Object.entries(options).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <FormModal
      title={t.title(teaching.profile.ask.fields[field])}
      submitLabel={t.apply}
      busy={busy}
      error={empty ? t.pickOne : declining ? undefined : error}
      extra={
        <button
          type="button"
          className={`${modal.button} ${styles.apart}`}
          data-extra
          disabled={busy}
          onClick={() => setDeclining(true)}
        >
          {t.decline}
        </button>
      }
      confirm={
        declining && (
          <Confirm
            title={t.declineTitle}
            text={t.declineText}
            backLabel={teaching.edit.back}
            actionLabel={t.decline}
            busy={busy}
            error={error}
            onBack={() => setDeclining(false)}
            onConfirm={() => onAnswer(null)}
          />
        )
      }
      onSubmit={submit}
      onClose={onClose}
    >
      <p className={modal.notice}>
        <strong>{t.asked}</strong> {request.text}
      </p>
      {field === "areas" && (
        <>
          {choices("areas", labels.teachingArea)}
          {values.areas.includes("other") && text("other", t.other, 300)}
        </>
      )}
      {field === "levels" && choices("levels", labels.tutorLevel)}
      {field === "experience" &&
        select(
          teaching.profile.experience,
          labels.experience,
          values.experience,
          (experience) => setValues({ ...values, experience }),
        )}
      {field === "education" && (
        <>
          {select(t.degree, labels.education, values.education, (education) =>
            setValues({ ...values, education }),
          )}
          {text("school", t.school, 160)}
          {text("major", t.major, 160)}
        </>
      )}
      {field === "certificates" && (
        <>
          <p className={modal.notice}>{t.original}</p>
          {select(t.certificate, labels.certificate, certificate.type, (type) =>
            setCertificate({ ...certificate, type }),
          )}
          {certificate.type === "other" && (
            <Field label={t.certificateName}>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={certificate.name}
                onChange={(event) =>
                  setCertificate({ ...certificate, name: event.target.value })
                }
              />
            </Field>
          )}
          <div className={modal.two}>
            <Field label={t.score}>
              <input
                type="text"
                maxLength={30}
                value={certificate.score}
                onChange={(event) =>
                  setCertificate({ ...certificate, score: event.target.value })
                }
              />
            </Field>
            <Field label={t.year}>
              <input
                type="number"
                min={1980}
                max={2100}
                value={certificate.year}
                onChange={(event) =>
                  setCertificate({ ...certificate, year: event.target.value })
                }
              />
            </Field>
          </div>
        </>
      )}
    </FormModal>
  );
}
