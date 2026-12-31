/*
 * The top of every record page (request, tutor, connection, choosing a tutor):
 * who it is, where it stands, how to reach them and the next action. Server
 * components.
 */
import type { ReactNode } from "react";

import { ArrowLeft, Phone, UserRound } from "lucide-react";
import Link from "next/link";

import { RecordCrumbs } from "./breadcrumb";
import { CopyButton } from "./detail-controls";
import { Muted, detailStyles as detail } from "./detail-view";
import { MailIcon } from "./icons";
import styles from "./tutor-profile.module.css";

type Tone = "learner" | "tutor" | "neutral";
const TONES: Record<Tone, string> = {
  learner: styles.toneLearner,
  tutor: "",
  neutral: styles.toneNeutral,
};

/** The square beside the name when there is no photo. */
export function CardIcon({
  tone,
  children = <UserRound size={36} strokeWidth={1.6} aria-hidden="true" />,
}: {
  tone: Tone;
  children?: ReactNode;
}) {
  return <span className={`${styles.photo} ${TONES[tone]}`}>{children}</span>;
}

/** A person in a list. */
export function PersonIcon({ tone }: { tone: "learner" | "tutor" }) {
  return (
    <span className={`${styles.person} ${TONES[tone]}`}>
      <UserRound size={20} strokeWidth={1.7} aria-hidden="true" />
    </span>
  );
}

export function RecordCard({
  back,
  crumb,
  icon,
  title,
  pill,
  headline,
  reach,
  steps,
  actions,
}: {
  back: { href: string; label: string };
  /** Last part of the breadcrumb; the title when left out. */
  crumb?: string;
  icon: ReactNode;
  title: string;
  pill?: { label?: string; tone?: "good" | "warn" };
  headline?: ReactNode;
  /** `PhoneItem` and `MailItem`. */
  reach?: ReactNode;
  steps?: { label: string; names: string[]; current: number };
  actions?: ReactNode;
}) {
  const pillTone =
    pill?.tone === "good"
      ? detail.pillGood
      : pill?.tone === "warn"
        ? detail.pillWarn
        : "";
  return (
    <>
      <RecordCrumbs parent={back} label={crumb ?? title} />
      {/* Phones: the header has no room for the full breadcrumb. */}
      <Link className={detail.back} href={back.href}>
        <ArrowLeft size={14} aria-hidden="true" />
        {back.label}
      </Link>
      <header className={styles.profile}>
        {icon}
        <div className={styles.copy}>
          <div className={styles.name}>
            <h1>{title}</h1>
            {pill && (
              <span className={`${detail.pill} ${pillTone}`}>{pill.label}</span>
            )}
          </div>
          {headline && <p className={styles.headline}>{headline}</p>}
          {reach && <ul className={styles.reach}>{reach}</ul>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
        {steps && (
          <ol className={styles.progress} aria-label={steps.label}>
            {steps.names.map((name, index) => (
              <li
                key={name}
                className={
                  index < steps.current
                    ? styles.progressDone
                    : index === steps.current
                      ? styles.progressNow
                      : undefined
                }
                aria-current={index === steps.current ? "step" : undefined}
              >
                {name}
              </li>
            ))}
          </ol>
        )}
      </header>
    </>
  );
}

export function PhoneItem({
  phone,
  note,
  copyLabel,
}: {
  phone?: string;
  note?: string;
  copyLabel: string;
}) {
  if (!phone) return null;
  return (
    <li>
      <Phone size={16} strokeWidth={1.7} aria-hidden="true" />
      <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
      {note && <Muted>{note}</Muted>}
      <CopyButton value={phone} label={copyLabel} />
    </li>
  );
}

export function MailItem({
  email,
  copyLabel,
}: {
  email?: string;
  copyLabel: string;
}) {
  if (!email) return null;
  return (
    <li>
      <MailIcon size={16} />
      <a href={`mailto:${email}`}>{email}</a>
      <CopyButton value={email} label={copyLabel} />
    </li>
  );
}

/** Label above value, in two columns; a missing value is a muted dash. */
export function Facts({
  items,
}: {
  items: { label: string; value?: ReactNode }[];
}) {
  return (
    <dl className={styles.facts}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || <Muted>—</Muted>}</dd>
        </div>
      ))}
    </dl>
  );
}
