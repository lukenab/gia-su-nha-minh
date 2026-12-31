import { TutorsIcon, UserIcon } from "@/features/admin/components/icons";
import { StatusBadge } from "@/features/admin/components/ui";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/shared/lib/options";

import type { getTutorPortal } from "../server/portal";

import { teachingSlots } from "../portal";
import { Card, Facts, HelpCard, PortalHeading } from "./portal-layout";
import { areasText, slotsText } from "./portal-text";
import styles from "./portal.module.css";
import { SchedulePicker, TakingSwitch } from "./tutor-controls";

type Portal = NonNullable<Awaited<ReturnType<typeof getTutorPortal>>>;

export async function TutorPortal({ portal }: { portal: Portal }) {
  const locale = await getAdminLocale();
  const { account } = adminMessages[locale];
  const { tutor: t, fields } = account;
  const labels = optionLabels(locale);
  const { teaching } = portal;
  return (
    <>
      <PortalHeading
        icon={<TutorsIcon size={26} />}
        tone="green"
        title={t.title}
      >
        <StatusBadge kind="tutor" status={portal.status} locale={locale} />
        <span>{portal.name}</span>
      </PortalHeading>
      <div className={styles.columns}>
        <div>
          <Card title={t.learners}>
            {portal.learners.length ? (
              <ul className={styles.learners}>
                {portal.learners.map((learner) => (
                  <li key={learner.id}>
                    <UserIcon size={20} />
                    <div>
                      <strong>{learner.name}</strong>
                      <span>{labelOf(labels.goal, learner.goal)}</span>
                      {learner.contact ? (
                        <span className={styles.reach}>
                          {learner.contact.phone && (
                            <a
                              href={`tel:${learner.contact.phone.replace(/[^\d+]/g, "")}`}
                            >
                              {learner.contact.phone}
                            </a>
                          )}
                          {learner.contact.email && (
                            <a href={`mailto:${learner.contact.email}`}>
                              {learner.contact.email}
                            </a>
                          )}
                          {learner.contact.channel && (
                            <span>
                              (
                              {labelOf(labels.channel, learner.contact.channel)}
                              )
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className={styles.reach}>{t.contactLocked}</span>
                      )}
                    </div>
                    <StatusBadge
                      kind="connection"
                      status={learner.status}
                      locale={locale}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.empty}>
                <h3>{t.empty}</h3>
                <p>{t.emptyHelp}</p>
              </div>
            )}
          </Card>
          <Card title={t.schedule}>
            {portal.approved ? (
              <>
                <p className={styles.note}>{t.scheduleHelp}</p>
                <SchedulePicker
                  saved={teaching.slots}
                  options={teachingSlots.map((value) => ({
                    value,
                    label: labels.slot[value],
                  }))}
                />
              </>
            ) : (
              <>
                <p className={styles.person}>
                  {slotsText(teaching.slots, labels) || fields.unknown}
                </p>
                <p className={styles.note}>{t.locked}</p>
              </>
            )}
          </Card>
          <Card title={t.profile}>
            <Facts
              items={[
                {
                  label: fields.areas,
                  value: areasText(teaching, labels),
                  wide: true,
                },
                {
                  label: fields.experience,
                  value: labelOf(labels.experience, teaching.experience),
                },
                {
                  label: fields.format,
                  value: labelOf(labels.format, teaching.format),
                },
                {
                  label: fields.rate,
                  value: moneyText(teaching.fee, locale) ?? fields.unknown,
                },
              ]}
            />
            <p className={styles.footnote}>{t.profileHelp}</p>
          </Card>
        </div>
        <div>
          <Card title={t.taking}>
            {portal.approved ? (
              <TakingSwitch saved={portal.accepting} />
            ) : (
              <p className={styles.note}>{t.locked}</p>
            )}
          </Card>
          <HelpCard />
        </div>
      </div>
    </>
  );
}
