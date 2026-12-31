"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import classStyles from "@/features/classes/components/classes.module.css";
import { HoursCard } from "@/features/classes/components/hours-card";
import { FormModal } from "@/features/classes/components/modal";
import { RoomEmpty, RoomPanel } from "@/features/classes/components/room-parts";
import styles from "@/features/classes/components/room.module.css";
import { site } from "@/shared/config/site";
import { formatDate } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import type { EditField } from "../profile";
import type { TutorPortal } from "../server/tutor-area";

import { slotsText } from "./portal-text";
import { TakingSwitch } from "./tutor-controls";
import { Photo } from "./tutor-photo";
import { useProfileForms } from "./tutor-profile-forms";
import tutorStyles from "./tutor.module.css";

const small = `${styles.button} ${styles.small}`;
const tag = (tone?: string) => `${classStyles.tag} ${tone ?? ""}`;

/** What learners are shown about the signed-in tutor, and how to change it. */
export function TutorProfile({ portal }: { portal: TutorPortal }) {
  const locale = useAdminLocale();
  const { teaching, account } = useT();
  const labels = optionLabels(locale);
  const t = teaching.profile;
  const { approved } = portal;
  const [viewing, setViewing] = useState(false);
  const { open, photoVersion, forms } = useProfileForms(portal);
  const fields = [...new Set(portal.requests.map(({ field }) => field))];
  const shared = { portal, photoVersion };
  const ask = (field: EditField, label: string) =>
    approved && (
      <button
        type="button"
        className={small}
        onClick={() => open({ kind: "ask", field })}
      >
        {label}
      </button>
    );

  return (
    <>
      <PageHeader
        title={teaching.nav.profile}
        description={t.about}
        actions={
          <button
            type="button"
            className={styles.button}
            onClick={() => setViewing(true)}
          >
            {t.preview}
          </button>
        }
      />
      <section className={`${styles.panel} ${tutorStyles.who}`}>
        <Photo {...shared} />
        <div>
          <h2>{portal.name}</h2>
          <p>{portal.headline || t.noHeadline}</p>
          {approved && (
            <span className={tutorStyles.chips}>
              <span className={tag(classStyles.good)}>{t.approved}</span>
              <span
                className={tag(portal.accepting ? classStyles.info : undefined)}
              >
                {portal.accepting ? t.taking : t.paused}
              </span>
            </span>
          )}
        </div>
        {approved && (
          <button
            type="button"
            className={small}
            onClick={() => open({ kind: "intro" })}
          >
            {t.editIntro}
          </button>
        )}
      </section>
      <div className={tutorStyles.columns}>
        <div>
          <RoomPanel
            title={t.expertise}
            about={approved && t.expertiseHelp}
            action={ask("areas", t.request)}
          >
            {fields.length > 0 && (
              <p className={`${classStyles.tag} ${tutorStyles.notice}`}>
                {t.requested(
                  fields.map((field) => t.ask.fields[field]).join(", "),
                )}
              </p>
            )}
            <Facts
              items={[
                [t.areas, <Areas key="areas" portal={portal} />],
                [
                  t.levels,
                  <Chips
                    key="levels"
                    items={portal.levels.map((level) =>
                      labelOf(labels.tutorLevel, level),
                    )}
                  />,
                ],
                [
                  t.experience,
                  labelOf(labels.experience, portal.teaching.experience),
                ],
                [t.bio, portal.bio || t.noBio],
              ]}
            />
          </RoomPanel>
          <RoomPanel
            title={t.education}
            about={t.educationHelp}
            action={ask("certificates", t.addCertificate)}
          >
            <Education portal={portal} />
          </RoomPanel>
        </div>
        <div>
          {approved && (
            <RoomPanel title={t.accept}>
              <TakingSwitch saved={portal.accepting} />
            </RoomPanel>
          )}
          <HoursCard
            role="tutor"
            className={`${styles.panel} ${tutorStyles.hours}`}
            buttonClass={small}
            saved={portal.hours}
            used={portal.usedHours}
            locked={approved ? undefined : account.tutor.locked}
            registered={slotsText(portal.teaching.slots, labels)}
          />
          <RoomPanel
            title={t.teaching}
            about={approved && t.teachingHelp}
            action={
              approved && (
                <button
                  type="button"
                  className={small}
                  aria-label={t.teach.title}
                  onClick={() => open({ kind: "teach" })}
                >
                  {t.editTeaching}
                </button>
              )
            }
          >
            <Terms portal={portal} />
          </RoomPanel>
        </div>
      </div>
      {viewing && (
        <FormModal
          title={t.view.title}
          description={t.view.about}
          size="large"
          view
          submitLabel={t.view.close}
          busy={false}
          onSubmit={() => setViewing(false)}
          onClose={() => setViewing(false)}
        >
          <LearnerView {...shared} />
        </FormModal>
      )}
      {forms}
    </>
  );
}

/** While the application is being checked, or when it was turned down. */
export function TutorWaiting({ portal }: { portal: TutorPortal }) {
  const { teaching, account } = useT();
  const t = teaching.waiting;
  const stopped = portal.status === "INELIGIBLE";
  if (stopped)
    return (
      <>
        <PageHeader title={teaching.nav.profile} />
        <RoomPanel title={account.help.title} about={t.stopped}>
          <div className={styles.empty}>
            <a
              className={styles.button}
              href={site.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {teaching.account.support}
              <span className={styles.hidden}> {teaching.account.newTab}</span>
            </a>
          </div>
        </RoomPanel>
      </>
    );
  const steps = [
    [t.received, formatDate(portal.submittedAt)],
    [t.reviewing, t.reviewingHelp],
    [t.done, t.doneHelp],
  ] as const;
  return (
    <>
      <PageHeader title={teaching.nav.profile} description={t.text} />
      <div className={tutorStyles.columns}>
        <RoomPanel title={t.title}>
          <ol className={tutorStyles.steps}>
            {steps.map(([title, text], index) => (
              <li
                key={title}
                data-done={index === 0 || undefined}
                aria-current={index === 1 ? "step" : undefined}
              >
                <i aria-hidden="true">
                  {index === 0 ? (
                    <Check size={16} strokeWidth={2.4} />
                  ) : (
                    index + 1
                  )}
                </i>
                <div>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              </li>
            ))}
          </ol>
        </RoomPanel>
        <RoomPanel title={t.meanwhile}>
          <ul className={styles.rows}>
            {[
              [t.originals, t.originalsHelp],
              [t.check, t.checkHelp],
            ].map(([title, text]) => (
              <li key={title}>
                <span className={styles.copy}>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </span>
              </li>
            ))}
          </ul>
        </RoomPanel>
      </div>
    </>
  );
}

/* ------------------------------- parts ------------------------------- */

type Shown = { portal: TutorPortal };

function Facts({ items }: { items: [string, React.ReactNode][] }) {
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

const Chips = ({ items }: { items: string[] }) => (
  <span className={tutorStyles.chips}>
    {items.map((item) => (
      <span key={item} className={classStyles.tag}>
        {item}
      </span>
    ))}
  </span>
);

function Areas({ portal }: Shown) {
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

function Terms({ portal }: Shown) {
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

function Education({ portal }: Shown) {
  const labels = optionLabels(useAdminLocale());
  const { degree, school, major } = portal.education;
  return (
    <>
      <ul className={styles.rows}>
        {school && (
          <li>
            <span className={styles.copy}>
              <strong>{school}</strong>
              <small>
                {[labelOf(labels.education, degree), major]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </span>
          </li>
        )}
      </ul>
      <Certificates portal={portal} />
    </>
  );
}

function Certificates({ portal, state = true }: Shown & { state?: boolean }) {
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

function LearnerView({
  portal,
  photoVersion,
}: Shown & { photoVersion: number }) {
  const labels = optionLabels(useAdminLocale());
  const t = useT().teaching.profile;
  return (
    <>
      <div className={tutorStyles.who}>
        <Photo portal={portal} photoVersion={photoVersion} />
        <div>
          <h2>{portal.name}</h2>
          {portal.headline && <p>{portal.headline}</p>}
        </div>
      </div>
      <div className={tutorStyles.view}>
        <div>
          <Facts
            items={[
              [t.areas, <Areas key="areas" portal={portal} />],
              [
                t.levels,
                <Chips
                  key="levels"
                  items={portal.levels.map((level) =>
                    labelOf(labels.tutorLevel, level),
                  )}
                />,
              ],
              [
                t.experience,
                labelOf(labels.experience, portal.teaching.experience),
              ],
              ...(portal.bio ? [[t.bio, portal.bio] as [string, string]] : []),
            ]}
          />
        </div>
        <div>
          <Terms portal={portal} />
          <Facts
            items={[
              [
                t.view.slots,
                slotsText(portal.teaching.slots, labels) || t.unknown,
              ],
              [
                t.view.certificates,
                <Certificates
                  key="certificates"
                  portal={portal}
                  state={false}
                />,
              ],
            ]}
          />
        </div>
      </div>
      <p className={styles.sub}>{t.view.contact}</p>
    </>
  );
}
