"use client";

import type { ReactNode } from "react";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import classStyles from "@/features/classes/components/classes.module.css";
import { RoomEmpty } from "@/features/classes/components/room-parts";
import styles from "@/features/classes/components/room.module.css";
import { labelOf } from "@/shared/lib/options";

import type { TutorCard } from "../server/portal";

import tutorStyles from "./tutor.module.css";

/* Parts of a tutor's profile, as the tutor and their learners see it. */

const tag = (tone?: string) => `${classStyles.tag} ${tone ?? ""}`;

type Shown = { portal: TutorCard };

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className={styles.facts}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Chips = ({ items }: { items: string[] }) => (
  <span className={tutorStyles.chips}>
    {items.map((item) => (
      <span key={item} className={classStyles.tag}>
        {item}
      </span>
    ))}
  </span>
);

export function Areas({ portal }: Shown) {
  const labels = optionLabels(useAdminLocale());
  const { areas, otherArea } = portal.teaching;
  return (
    <Chips
      items={areas.map((area) =>
        area === "other" && otherArea
          ? otherArea
          : labelOf(labels.teachingArea, area),
      )}
    />
  );
}

export function Terms({ portal }: Shown) {
  const locale = useAdminLocale();
  const labels = optionLabels(locale);
  const t = useT().teaching.profile;
  const { format, fee } = portal.teaching;
  const money = moneyText(fee, locale);
  return (
    <Facts
      items={[
        [t.format, labelOf(labels.format, format)],
        ...(format === "online"
          ? []
          : [[t.area, portal.area || t.unknown] as [string, string]]),
        [t.fee, money ? t.perLesson(money) : t.unknown],
      ]}
    />
  );
}

export function Certificates({
  portal,
  state = true,
}: Shown & { state?: boolean }) {
  const labels = optionLabels(useAdminLocale());
  const t = useT().teaching.profile;
  const { certificates, certificatesText, certificatesVerified } = portal;
  const rows = certificates.length
    ? certificates.map((item) => ({
        title:
          item.type === "other"
            ? item.name
            : labelOf(labels.certificate, item.type),
        about: [item.score, item.year].filter(Boolean).join(" · "),
      }))
    : certificatesText
      ? [{ title: certificatesText, about: "" }]
      : [];
  if (!rows.length || (!state && !certificatesVerified))
    return <RoomEmpty title={t.noCertificates} />;
  return (
    <ul className={styles.rows}>
      {rows.map(({ title, about }, index) => (
        <li key={index}>
          <span className={styles.copy}>
            <strong>{title}</strong>
            {about && <small>{about}</small>}
          </span>
          {state && (
            <span
              className={tag(
                certificatesVerified ? classStyles.good : classStyles.attention,
              )}
            >
              {certificatesVerified ? t.verified : t.unverified}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
