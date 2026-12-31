"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Toast } from "@/features/admin/components/toast";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import {
  Field,
  FormModal,
  modalStyles as modal,
} from "@/features/classes/components/modal";
import styles from "@/features/classes/components/room.module.css";
import {
  MAX_SOURCE_BYTES,
  PHOTO_ACCEPT,
  toSquareJpeg,
} from "@/features/tutor-applications/components/photo-field";
import { BIO_MAX } from "@/features/tutor-applications/limits";

import type { TutorPortal } from "../server/tutor-area";

import {
  FEE_STEP,
  HEADLINE_MAX,
  MAX_FEE,
  MIN_FEE,
  editFields,
  hasContact,
  type EditField,
  type ProfileInput,
} from "../profile";
import { Photo } from "./tutor-photo";
import tutorStyles from "./tutor.module.css";

type ProfileForm =
  | { kind: "intro" | "teach" }
  | { kind: "ask"; field: EditField };
type Input = Extract<ProfileInput, { action: "intro" }>;

const send = async (url: string, method: "PATCH" | "PUT", body: object) => {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 401) window.location.assign("/login");
    return response.status;
  } catch {
    return 0;
  }
};

/** The forms of the profile page, and the toast that says it was saved. */
export function useProfileForms(portal: TutorPortal) {
  const { teaching, account } = useT();
  const t = teaching.profile;
  const router = useRouter();
  const [form, setForm] = useState<ProfileForm>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  /** Changes the address of the photo, so the new one is loaded. */
  const [photoVersion, setPhotoVersion] = useState(0);

  function open(next: ProfileForm) {
    setError("");
    setForm(next);
  }
  async function save(input: ProfileInput, message: string, photo = "") {
    setBusy(true);
    setError("");
    let status = photo
      ? await send("/api/account/tutor/photo", "PUT", { photo })
      : 200;
    if (photo && status === 200) setPhotoVersion((version) => version + 1);
    if (status === 200)
      status = await send("/api/account/tutor/profile", "PATCH", input);
    setBusy(false);
    if (status === 200) {
      setForm(undefined);
      setToast(message);
      router.refresh();
      return;
    }
    const { errors } = teaching;
    setError(
      status === 0
        ? errors.offline
        : status === 409
          ? account.tutor.locked
          : status === 422 && input.action === "request"
            ? t.ask.tooMany
            : status === 400 || status === 422
              ? errors.invalid
              : errors.failed,
    );
  }

  const props = { busy, error, save, onClose: () => setForm(undefined) };
  return {
    open,
    photoVersion,
    forms: (
      <>
        {form?.kind === "intro" && (
          <IntroForm {...props} portal={portal} photoVersion={photoVersion} />
        )}
        {form?.kind === "teach" && <TeachForm {...props} portal={portal} />}
        {form?.kind === "ask" && <AskForm {...props} first={form.field} />}
        {toast && (
          <Toast key={toast} message={toast} onDismiss={() => setToast("")} />
        )}
      </>
    ),
  };
}

type FormProps = {
  portal: TutorPortal;
  busy: boolean;
  error: string;
  save: (input: ProfileInput, message: string, photo?: string) => void;
  onClose: () => void;
};

function IntroForm({
  portal,
  photoVersion,
  save,
  ...frame
}: FormProps & { photoVersion: number }) {
  const t = useT().teaching.profile.intro;
  const [photo, setPhoto] = useState("");
  const [problem, setProblem] = useState("");
  const [reading, setReading] = useState(false);
  const [text, setText] = useState<Omit<Input, "action">>({
    headline: portal.headline,
    bio: portal.bio,
  });

  async function pick(file: File | undefined) {
    if (!file) return;
    setProblem("");
    if (!PHOTO_ACCEPT.split(",").includes(file.type)) {
      setProblem(t.badType);
      return;
    }
    setReading(true);
    try {
      if (file.size > MAX_SOURCE_BYTES) throw new Error("too large");
      setPhoto((await toSquareJpeg(file)).dataUrl);
    } catch {
      setProblem(t.badPhoto);
    }
    setReading(false);
  }
  return (
    <FormModal
      {...frame}
      error={problem || frame.error}
      title={t.title}
      submitLabel={t.save}
      disabled={reading}
      onSubmit={() => {
        if (hasContact(text.headline) || hasContact(text.bio))
          setProblem(t.hasContact);
        else {
          setProblem("");
          save({ action: "intro", ...text }, t.saved, photo);
        }
      }}
    >
      <div className={tutorStyles.pick}>
        <Photo
          portal={portal}
          photoVersion={photoVersion}
          src={photo || undefined}
        />
        <label className={styles.button}>
          {t.change}
          <input
            type="file"
            accept={PHOTO_ACCEPT}
            onChange={(event) => void pick(event.target.files?.[0])}
          />
        </label>
      </div>
      <Field label={t.headline}>
        <input
          type="text"
          required
          maxLength={HEADLINE_MAX}
          data-autofocus
          value={text.headline}
          onChange={(event) =>
            setText({ ...text, headline: event.target.value })
          }
        />
      </Field>
      <Field label={t.bio} hint={t.rule}>
        <textarea
          maxLength={BIO_MAX}
          rows={5}
          value={text.bio}
          onChange={(event) => setText({ ...text, bio: event.target.value })}
        />
      </Field>
    </FormModal>
  );
}

type Format = Extract<ProfileInput, { action: "teaching" }>["format"];
const FORMATS: Format[] = ["online", "in_person", "either"];

function TeachForm({ portal, save, ...frame }: FormProps) {
  const labels = optionLabels(useAdminLocale());
  const {
    format: formatLabel,
    area: areaLabel,
    teach: t,
  } = useT().teaching.profile;
  const [format, setFormat] = useState<Format | undefined>(
    FORMATS.find((item) => item === portal.teaching.format),
  );
  const [area, setArea] = useState(portal.area);
  const [fee, setFee] = useState(String(portal.teaching.fee ?? ""));
  return (
    <FormModal
      {...frame}
      title={t.title}
      submitLabel={t.save}
      onSubmit={() =>
        format &&
        save({ action: "teaching", format, area, fee: Number(fee) }, t.saved)
      }
    >
      <fieldset>
        <legend className={modal.legend}>{formatLabel}</legend>
        <div className={modal.options}>
          {FORMATS.map((item) => (
            <label key={item} className={modal.option}>
              <input
                type="radio"
                name="format"
                required
                checked={format === item}
                onChange={() => setFormat(item)}
              />
              {labels.format[item]}
            </label>
          ))}
        </div>
      </fieldset>
      {format !== "online" && (
        <Field label={areaLabel}>
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={area}
            onChange={(event) => setArea(event.target.value)}
          />
        </Field>
      )}
      <Field label={t.fee} hint={t.feeHint}>
        <input
          type="number"
          inputMode="numeric"
          required
          min={MIN_FEE}
          max={MAX_FEE}
          step={FEE_STEP}
          value={fee}
          onChange={(event) => setFee(event.target.value)}
        />
      </Field>
    </FormModal>
  );
}

function AskForm({
  first,
  save,
  ...frame
}: Omit<FormProps, "portal"> & { first: EditField }) {
  const t = useT().teaching.profile.ask;
  const [field, setField] = useState(first);
  const [text, setText] = useState("");
  return (
    <FormModal
      {...frame}
      title={t.title}
      submitLabel={t.save}
      onSubmit={() => save({ action: "request", field, text }, t.saved)}
    >
      <Field label={t.field}>
        <select
          value={field}
          onChange={(event) => {
            const next = editFields.find((item) => item === event.target.value);
            if (next) setField(next);
          }}
        >
          {editFields.map((item) => (
            <option key={item} value={item}>
              {t.fields[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t.text} hint={t.hint}>
        <textarea
          required
          maxLength={300}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>
    </FormModal>
  );
}
