"use client";

import { KeyRound, Languages, LifeBuoy } from "lucide-react";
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
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { site } from "@/shared/config/site";
import { useFreshPrefetch } from "@/shared/lib/use-fresh-prefetch";

import styles from "./tutor.module.css";

type Page = "home" | "classes" | "schedule" | "profile";
const PAGES: { page: Page; href: string; icon: ComponentType<IconProps> }[] = [
  { page: "home", href: "/account", icon: HomeIcon },
  { page: "classes", href: "/account/classes", icon: TutorsIcon },
  { page: "schedule", href: "/account/schedule", icon: CalendarIcon },
  { page: "profile", href: "/account/profile", icon: UserIcon },
];

const isOpen = (href: string, pathname: string) =>
  pathname === href || (href !== "/account" && pathname.startsWith(`${href}/`));

const InsideShell = createContext(false);
/** The learner page has no frame yet, so the placeholders do not fit there. */
export const useInsideTutorShell = () => use(InsideShell);

/** Frame of the tutor area: the same look as the admin area. */
export function TutorShell({
  name,
  email,
  tasks,
  waiting,
  children,
}: {
  name: string;
  email: string;
  /** Things to do in all classes together. */
  tasks: number;
  /** Not approved yet: only the profile can be opened. */
  waiting: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const locale = useAdminLocale();
  const setLocale = useSetAdminLocale();
  const { shell, teaching, account } = useT();
  const { nav, account: t } = teaching;
  const { theme, toggleTheme } = useAdminTheme();
  const preload = useFreshPrefetch() === true;
  const [signingOut, setSigningOut] = useState(false);
  const pages = waiting ? PAGES.slice(-1) : PAGES;
  const open = PAGES.find(({ href }) => isOpen(href, pathname));

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    window.location.assign("/login?status=signed_out");
  }

  const links = (tab: boolean) =>
    pages.map(({ page, href, icon: Icon }) => {
      const short = tab && page === "profile" ? nav.profileShort : nav[page];
      return (
        <IntentLink
          key={href}
          href={href}
          className={tab ? adminStyles.tab : adminStyles.navLink}
          aria-current={isOpen(href, pathname) ? "page" : undefined}
          aria-label={short === nav[page] ? undefined : nav[page]}
          preload={preload && pathname !== href}
        >
          <Icon />
          <span className={adminStyles.navLabel}>{short}</span>
          {page === "home" && tasks > 0 && (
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
      <aside className={adminStyles.sidebar} aria-label={nav.label}>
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
          <nav className={adminStyles.nav} aria-label={nav.label}>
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
              page={{ label: nav[open.page], href: open.href }}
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
                  {
                    label: nav.profile,
                    icon: UserIcon,
                    href: "/account/profile",
                  },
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

      {!waiting && (
        <nav className={adminStyles.tabBar} aria-label={nav.label}>
          {links(true)}
        </nav>
      )}
    </div>
  );
}
