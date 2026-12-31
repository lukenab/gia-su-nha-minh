"use client";

import { ChartNoAxesColumn, KeyRound, Languages, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Suspense,
  createContext,
  use,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import adminStyles from "@/features/admin/components/admin.module.css";
import { Breadcrumb } from "@/features/admin/components/breadcrumb";
import { DropdownMenu } from "@/features/admin/components/dropdown-menu";
import {
  CalendarIcon,
  ChevronsIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  SunIcon,
  TutorsIcon,
  UserIcon,
  WorkflowIcon,
  type IconProps,
} from "@/features/admin/components/icons";
import { IntentLink } from "@/features/admin/components/intent-link";
import { KeepFresh } from "@/features/admin/components/keep-fresh";
import { THEME_INIT_SCRIPT } from "@/features/admin/components/shell-preferences";
import { useAdminTheme } from "@/features/admin/components/use-admin-theme";
import {
  useAdminLocale,
  useSetAdminLocale,
  useT,
} from "@/features/admin/i18n/client";
import { useClassHref } from "@/features/classes/components/class-href";
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { site } from "@/shared/config/site";
import { useFreshPrefetch } from "@/shared/lib/use-fresh-prefetch";

import styles from "./tutor.module.css";

export type ShellPage = {
  key: string;
  href: string;
  icon: ComponentType<IconProps>;
  label: string;
  /** Fits the tab bar of a phone. */
  short?: string;
};

function useTutorPages(): ShellPage[] {
  const { nav } = useT().teaching;
  return [
    { key: "home", href: "/account", icon: HomeIcon, label: nav.home },
    {
      key: "classes",
      href: "/account/classes",
      icon: TutorsIcon,
      label: nav.classes,
    },
    {
      key: "schedule",
      href: "/account/schedule",
      icon: CalendarIcon,
      label: nav.schedule,
    },
    {
      key: "profile",
      href: "/account/profile",
      icon: UserIcon,
      label: nav.profile,
      short: nav.profileShort,
    },
  ];
}

const ResultsIcon = (props: IconProps) => (
  <ChartNoAxesColumn
    size={19}
    strokeWidth={1.6}
    aria-hidden="true"
    {...props}
  />
);

function useLearnerPages(): ShellPage[] {
  const { nav, short } = useT().learning;
  return [
    { key: "home", href: "/account", icon: HomeIcon, label: nav.home },
    {
      key: "schedule",
      href: "/account/schedule",
      icon: CalendarIcon,
      label: nav.schedule,
      short: short.schedule,
    },
    {
      key: "syllabus",
      href: "/account/syllabus",
      icon: WorkflowIcon,
      label: nav.syllabus,
      short: short.syllabus,
    },
    {
      key: "results",
      href: "/account/results",
      icon: ResultsIcon,
      label: nav.results,
    },
    {
      key: "class",
      href: "/account/class",
      icon: UserIcon,
      label: nav.class,
      short: short.class,
    },
  ];
}

const isOpen = (href: string, pathname: string) =>
  pathname === href || (href !== "/account" && pathname.startsWith(`${href}/`));

const InsideShell = createContext(false);
/** Without a frame, as on error pages, the placeholders do not fit. */
export const useInsideTutorShell = () => use(InsideShell);

type Member = { name: string; email: string; children: ReactNode };

export function TutorShell({
  waiting,
  ...props
}: Member & {
  /** Things to do in all classes together. */
  tasks: number;
  /** Not approved yet: only the profile can be opened. */
  waiting: boolean;
}) {
  const { nav } = useT().teaching;
  return (
    <AccountShell
      {...props}
      label={nav.label}
      pages={useTutorPages()}
      onlyLast={waiting}
      profile
    />
  );
}

export function LearnerShell({
  classes,
  children,
  ...props
}: Member & {
  /** Every class of the learner, in the order they are offered. */
  classes: { id: string; label: string; ready: boolean }[];
}) {
  const { nav, choose } = useT().learning;
  const pathname = usePathname();
  const { asked } = useClassHref();
  const chosen = classes.find(({ id }) => id === asked) ?? classes[0];
  return (
    <AccountShell
      {...props}
      label={nav.label}
      pages={useLearnerPages()}
      // Until the class opens there is nothing on the other pages.
      onlyLast={!chosen?.ready}
    >
      {classes.length > 1 && (
        <nav className={styles.chooser} aria-label={choose}>
          {classes.map(({ id, label }) => (
            <Link
              key={id}
              href={`${pathname}?class=${id}`}
              aria-current={id === chosen?.id ? "true" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      {children}
    </AccountShell>
  );
}

/** Frame of both areas: the same look as the admin area. */
function AccountShell({
  name,
  email,
  label,
  pages: all,
  onlyLast,
  tasks = 0,
  profile = false,
  children,
}: Member & {
  label: string;
  pages: ShellPage[];
  onlyLast: boolean;
  tasks?: number;
  /** Whether the account menu links to the profile. */
  profile?: boolean;
}) {
  const pathname = usePathname();
  const locale = useAdminLocale();
  const setLocale = useSetAdminLocale();
  const { shell, teaching, account } = useT();
  const { nav, account: t } = teaching;
  const { withClass } = useClassHref();
  const { theme, toggleTheme } = useAdminTheme();
  const preload = useFreshPrefetch() === true;
  const [signingOut, setSigningOut] = useState(false);
  const pages = onlyLast ? all.slice(-1) : all;
  const open = all.find(({ href }) => isOpen(href, pathname));

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    window.location.assign("/login?status=signed_out");
  }

  const links = (tab: boolean) =>
    pages.map(({ key, href, icon: Icon, label: full, short }) => {
      const shown = tab && short ? short : full;
      return (
        <IntentLink
          key={key}
          href={withClass(href)}
          className={tab ? adminStyles.tab : adminStyles.navLink}
          aria-current={isOpen(href, pathname) ? "page" : undefined}
          aria-label={shown === full ? undefined : full}
          preload={preload && pathname !== href}
        >
          <Icon />
          <span className={adminStyles.navLabel}>{shown}</span>
          {key === "home" && tasks > 0 && (
            <span className={adminStyles.navBadge}>
              <span aria-hidden="true">{tasks > 99 ? "99+" : tasks}</span>
              <span className={adminStyles.srOnly}>{nav.tasks(tasks)}</span>
            </span>
          )}
        </IntentLink>
      );
    });

  return (
    // The script below may set the theme before hydration.
    <div
      className={`${adminStyles.root} ${styles.shell}`}
      data-theme={theme}
      lang={locale}
      suppressHydrationWarning
    >
      <script
        // Runs only from the server HTML; React does not run it afterwards.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
      />
      <Suspense fallback={null}>
        <KeepFresh />
      </Suspense>
      <a className={adminStyles.skip} href="#main">
        {account.skip}
      </a>
      <aside className={adminStyles.sidebar} aria-label={label}>
        <div className={adminStyles.sidebarInner}>
          <div className={adminStyles.sidebarHead}>
            <Link
              href="/"
              className={adminStyles.brand}
              aria-label="Gia Sư Nhà Mình"
            >
              <BrandLockup />
            </Link>
          </div>
          <nav className={adminStyles.nav} aria-label={label}>
            <div className={adminStyles.navGroup}>
              <div className={adminStyles.navList}>{links(false)}</div>
            </div>
          </nav>
        </div>
      </aside>

      <div className={adminStyles.body}>
        <header className={adminStyles.header}>
          <Link
            href="/"
            className={adminStyles.headerBrand}
            aria-label="Gia Sư Nhà Mình"
          >
            <BrandLockup />
          </Link>
          {open && (
            <Breadcrumb
              label={shell.breadcrumb}
              page={{ label: open.label, href: open.href }}
              isPageOpen={pathname === open.href}
              heading={false}
            />
          )}
          <div className={adminStyles.headerActionsEnd}>
            <button
              type="button"
              className={`${adminStyles.iconButton} ${adminStyles.headerControl}`}
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? shell.theme.toLight : shell.theme.toDark
              }
            >
              <span className={adminStyles.themeGlyph} aria-hidden="true">
                <SunIcon className={adminStyles.sun} />
                <MoonIcon className={adminStyles.moon} />
              </span>
            </button>
            <DropdownMenu
              key={pathname}
              label={t.label}
              triggerLabel={t.trigger(name)}
              triggerClassName={styles.account ?? ""}
              trigger={
                <>
                  <span className={styles.person} aria-hidden="true">
                    <UserIcon size={18} />
                  </span>
                  <span className={styles.accountName}>{name}</span>
                  <ChevronsIcon size={15} className={styles.accountName} />
                </>
              }
              header={
                <div className={adminStyles.accountSummary}>
                  <span className={adminStyles.accountSummaryCopy}>
                    <strong>{name}</strong>
                    <span>{email}</span>
                  </span>
                </div>
              }
              groups={[
                [
                  ...(profile
                    ? [
                        {
                          label: nav.profile,
                          icon: UserIcon,
                          href: "/account/profile",
                        },
                      ]
                    : []),
                  {
                    label: t.password,
                    icon: KeyRound,
                    href: "/forgot-password",
                  },
                  {
                    label: t.language,
                    icon: Languages,
                    onSelect: () => setLocale(locale === "vi" ? "en" : "vi"),
                  },
                  {
                    label: t.support,
                    icon: LifeBuoy,
                    href: site.facebookUrl,
                    newTabHint: t.newTab,
                  },
                ],
                [
                  {
                    label: t.signOut,
                    icon: LogOutIcon,
                    tone: "danger",
                    onSelect: () => void signOut(),
                  },
                ],
              ]}
              className={adminStyles.accountDropdown}
            />
          </div>
        </header>
        <main id="main" className={adminStyles.main} tabIndex={-1}>
          <InsideShell value={true}>{children}</InsideShell>
        </main>
      </div>

      {!onlyLast && (
        <nav className={adminStyles.tabBar} aria-label={label}>
          {links(true)}
        </nav>
      )}
    </div>
  );
}
