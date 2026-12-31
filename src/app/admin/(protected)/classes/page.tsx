import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ClockIcon,
  InfoIcon,
  TaskIcon,
  TutorsIcon,
  UserIcon,
} from "@/features/admin/components/icons";
import { ListPager } from "@/features/admin/components/list-controls";
import {
  ColumnHead,
  Empty,
  ListEmpty,
  ListFrame,
  PrimaryCell,
  listStyles as list,
} from "@/features/admin/components/list-view";
import { ErrorNotice, PageHeader } from "@/features/admin/components/ui";
import { optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import { parseClassListParams } from "@/features/admin/validation";
import styles from "@/features/classes/components/classes.module.css";
import {
  OpenClassButton,
  OpenClassProvider,
} from "@/features/classes/components/open-class";
import { WarningTags } from "@/features/classes/components/tags";
import {
  listClasses,
  listWaitingPairs,
} from "@/features/classes/server/service";
import { scheduleText } from "@/features/classes/text";
import { labelOf } from "@/shared/lib/options";

export const dynamic = "force-dynamic";

const PATH = "/admin/classes";

export default async function ClassesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const { rows } = await getDisplayPreferences();
  const params = parseClassListParams(await searchParams, rows);
  const locale = await getAdminLocale();
  const { classes: t, shell } = adminMessages[locale];
  const goals = optionLabels(locale).goal;
  const data = await Promise.all([
    listClasses(actor, params),
    listWaitingPairs(actor),
  ]).catch(() => null);
  const title = shell.pages.classes.title;
  if (!data)
    return (
      <>
        <PageHeader title={title} description={t.description} />
        <ErrorNotice>{t.loadListError}</ErrorNotice>
      </>
    );
  const [result, waiting] = data;

  return (
    <OpenClassProvider pairs={waiting}>
      <PageHeader
        title={title}
        description={t.description}
        actions={waiting.length > 0 && <OpenClassButton primary />}
      />
      {waiting.length > 0 && (
        <section className={styles.waiting} aria-labelledby="waiting">
          <h2 id="waiting">{t.waiting.title}</h2>
          <p>{t.waiting.about}</p>
          <ul>
            {waiting.map((pair) => {
              const ready = pair.learnerReady && pair.tutorReady;
              return (
                <li key={pair.id}>
                  <div>
                    <strong>{pair.learnerName}</strong>
                    <span>
                      {labelOf(goals, pair.goal)} · {pair.tutorName}
                    </span>
                  </div>
                  <span
                    className={`${styles.tag} ${ready ? styles.good : styles.attention}`}
                  >
                    {ready ? t.waiting.ready : t.waiting.notReady}
                  </span>
                  <OpenClassButton connection={pair.id} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <ListFrame
        toolbar={null}
        footer={
          result.total > 0 && (
            <ListPager
              first={result.first}
              last={result.last}
              total={result.total}
              page={result.page}
              pages={result.pages}
              rows={params.size}
              noun={[t.noun.one, t.noun.many]}
            />
          )
        }
      >
        {result.items.length ? (
          <table className={`${list.table} ${styles.table}`}>
            <thead>
              <tr>
                <ColumnHead icon={UserIcon}>{t.columns.learner}</ColumnHead>
                <ColumnHead icon={TutorsIcon}>{t.columns.tutor}</ColumnHead>
                <ColumnHead icon={TaskIcon}>{t.columns.progress}</ColumnHead>
                <ColumnHead icon={ClockIcon} wideOnly>
                  {t.columns.attendance}
                </ColumnHead>
                <ColumnHead icon={InfoIcon}>{t.columns.state}</ColumnHead>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <PrimaryCell
                      icon={UserIcon}
                      href={`${PATH}/${item.id}`}
                      title={
                        <>
                          {item.learnerName}
                          <span className={styles.sub}>
                            {labelOf(goals, item.goal)}
                          </span>
                        </>
                      }
                    />
                  </td>
                  <td>
                    {item.tutorName}
                    <span className={styles.sub}>
                      {scheduleText(item.slots, item.minutes, t)}
                    </span>
                  </td>
                  <td>
                    <div className={styles.progress}>
                      {t.progress(item.held, item.planned)}
                      <div className={styles.bar} aria-hidden="true">
                        <i
                          style={{
                            width: `${item.planned ? (item.held / item.planned) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className={list.wideOnly}>
                    {item.attendance === null ? (
                      <Empty>{t.noAttendance}</Empty>
                    ) : (
                      `${item.attendance}%`
                    )}
                  </td>
                  <td>
                    <WarningTags item={item} t={t} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ListEmpty title={t.empty.title}>{t.empty.body}</ListEmpty>
        )}
      </ListFrame>
    </OpenClassProvider>
  );
}
