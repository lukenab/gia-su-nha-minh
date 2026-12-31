import { Check, Lock } from "lucide-react";
import Link from "next/link";

import { InfoIcon, UserIcon } from "@/features/admin/components/icons";
import { StatusBadge } from "@/features/admin/components/ui";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { relativeTime } from "@/features/admin/i18n/relative-time";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { HoursCard } from "@/features/classes/components/hours-card";
import { formatDateTime } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import type { getLearnerPortal } from "../server/portal";

import { Card, Facts, HelpCard, PortalHeading } from "./portal-layout";
import { areasText, slotsText } from "./portal-text";
import styles from "./portal.module.css";

type Portal = Awaited<ReturnType<typeof getLearnerPortal>>;

export async function LearnerPortal({
  portal,
  chosen,
}: {
  portal: Portal;
  /** Connection in the address; ignored unless it is this learner's own. */
  chosen?: string;
}) {
  const locale = await getAdminLocale();
  const { account } = adminMessages[locale];
  const { learner: t, fields, contact } = account;
  const labels = optionLabels(locale);
  const { connections } = portal;
  const current =
    connections.find((connection) => connection.id === chosen) ??
    connections[0];
  const needs = current ? current.needs : portal.latestNeeds;
  const tutor = current?.tutor;
  const reach = tutor?.contact;
  const done = !current?.paid ? 4 : current.started ? 6 : 5;

  return (
    <>
      <PortalHeading icon={<UserIcon size={26} />} tone="blue" title={t.title}>
        {current && (
          <>
            <StatusBadge
              kind="connection"
              status={current.status}
              locale={locale}
            />
            <time
              dateTime={current.updatedAt}
              title={formatDateTime(current.updatedAt)}
            >
              {t.updated(relativeTime(current.updatedAt, locale).toLowerCase())}
            </time>
          </>
        )}
      </PortalHeading>

      {connections.length > 1 && (
        <nav className={styles.chooser} aria-label={t.choose}>
          {connections.map((connection) => (
            <Link
              key={connection.id}
              href={`/account?connection=${connection.id}`}
              aria-current={connection === current ? "page" : undefined}
            >
              {connection.tutor?.name ?? t.tutor}
              {connection.needs &&
                ` · ${labelOf(labels.goal, connection.needs.goal)}`}
            </Link>
          ))}
        </nav>
      )}

      {current && (
        <section className={styles.card} aria-label={t.progress}>
          <ol className={styles.steps}>
            {t.steps.map((step, index) => (
              <li
                key={step}
                data-done={index < done || undefined}
                aria-current={index === done ? "step" : undefined}
              >
                <span aria-hidden="true">
                  {index < done ? (
                    <Check size={16} strokeWidth={2.6} />
                  ) : (
                    index + 1
                  )}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className={styles.next}>
            <InfoIcon size={20} />
            {!current.paid ? t.pay : current.started ? t.started : t.next}
          </p>
        </section>
      )}

      <div className={styles.columns}>
        <div>
          {!current && (
            <section className={styles.card}>
              <div className={styles.empty}>
                <h2>{t.empty}</h2>
                <p>{t.emptyHelp}</p>
              </div>
            </section>
          )}
          {tutor && (
            <>
              <Card title={t.tutor}>
                <p className={styles.person}>{tutor.name}</p>
                <Facts
                  items={[
                    {
                      label: fields.areas,
                      value: areasText(tutor, labels),
                      wide: true,
                    },
                    {
                      label: fields.experience,
                      value: labelOf(labels.experience, tutor.experience),
                    },
                    {
                      label: fields.format,
                      value: labelOf(labels.format, tutor.format),
                    },
                    {
                      label: fields.slots,
                      value: slotsText(tutor.slots, labels) || fields.unknown,
                    },
                    {
                      label: fields.rate,
                      value: moneyText(tutor.fee, locale) ?? fields.unknown,
                    },
                  ]}
                />
              </Card>
              <Card title={t.contact}>
                {reach ? (
                  <dl className={styles.contact}>
                    {reach.phone && (
                      <div>
                        <dt>{contact.phone}</dt>
                        <dd>
                          <a href={`tel:${reach.phone.replace(/[^\d+]/g, "")}`}>
                            {reach.phone}
                          </a>
                        </dd>
                      </div>
                    )}
                    {reach.email && (
                      <div>
                        <dt>{contact.email}</dt>
                        <dd>
                          <a href={`mailto:${reach.email}`}>{reach.email}</a>
                        </dd>
                      </div>
                    )}
                    {reach.channel && (
                      <div>
                        <dt>{contact.channel}</dt>
                        <dd>{labelOf(labels.channel, reach.channel)}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className={styles.hint}>
                    <Lock size={17} aria-hidden="true" />
                    {t.contactLocked}
                  </p>
                )}
              </Card>
            </>
          )}
          {needs && (
            <HoursCard
              role="learner"
              className={styles.card}
              buttonClass={styles.button}
              saved={portal.hours}
              registered={slotsText(needs.slots, labels)}
            />
          )}
          {needs && (
            <Card title={t.needs}>
              <Facts
                items={[
                  {
                    label: fields.goal,
                    value: labelOf(labels.goal, needs.goal),
                  },
                  {
                    label: fields.level,
                    value: labelOf(labels.level, needs.level),
                  },
                  {
                    label: fields.times,
                    value:
                      slotsText(needs.slots, labels) ||
                      needs.availability ||
                      fields.unknown,
                  },
                  {
                    label: fields.budget,
                    value: moneyText(needs.budget, locale) ?? fields.unknown,
                  },
                ]}
              />
            </Card>
          )}
        </div>
        <div>
          {current && (
            <Card title={t.fee}>
              <p className={styles.fee}>{moneyText(current.fee, locale)}</p>
              <p className={styles.note}>{current.paid ? t.paid : t.due}</p>
            </Card>
          )}
          <HelpCard />
        </div>
      </div>
    </>
  );
}
