"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import type { TableDensity } from "@/features/admin/preferences";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { convertedPage, type AdminPageKey } from "@/features/admin/i18n/routes";
import { initialsOf, settingsTabHref } from "@/features/admin/settings-page";
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { useFreshPrefetch } from "@/shared/lib/use-fresh-prefetch";

import styles from "./admin.module.css";
import { Breadcrumb } from "./breadcrumb";
import { DropdownMenu } from "./dropdown-menu";
import { HeaderSearch } from "./header-search";
import {
  CalendarIcon,
  ChevronDownIcon,
  CloseIcon,
  ConnectionsIcon,
  ExternalLinkIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  ReportsIcon,
  RequestsIcon,
  SettingsIcon,
  SidebarToggleIcon,
  SunIcon,
  TutorsIcon,
  UserIcon,
  type IconProps,
} from "./icons";
import { IntentLink } from "./intent-link";
import { KeepFresh } from "./keep-fresh";
import { NotificationMenu } from "./notification-menu";
import { SHELL_INIT_SCRIPT } from "./shell-preferences";
import { useAdminSummary, type NavCounts } from "./use-admin-summary";
import { useAdminTheme } from "./use-admin-theme";
import { useListRows } from "./use-list-rows";
import { useSidebarCollapsed } from "./use-sidebar-collapsed";

type BadgeKind = "requests" | "tutors" | "classes";
type NavItem = {
  page: AdminPageKey;
  href: string;
  icon: ComponentType<IconProps>;
  badge?: BadgeKind;
};

const OVERVIEW: NavItem = { page: "overview", href: "/admin", icon: HomeIcon };
const REPORTS: NavItem = {
  page: "reports",
  href: "/admin/reports",
  icon: ReportsIcon,
};
const WORKFLOW: NavItem[] = [
  {
    page: "requests",
    href: "/admin/requests",
    icon: RequestsIcon,
    badge: "requests",
  },
  {
    page: "tutors",
    href: "/admin/tutors",
    icon: TutorsIcon,
    badge: "tutors",
  },
  { page: "connections", href: "/admin/connections", icon: ConnectionsIcon },
];
const TRAINING: NavItem[] = [
  {
    page: "classes",
    href: "/admin/classes",
    icon: CalendarIcon,
    badge: "classes",
  },
];
const SYSTEM: NavItem[] = [
  { page: "accounts", href: "/admin/accounts", icon: UserIcon },
  { page: "settings", href: "/admin/settings", icon: SettingsIcon },
];

const GROUPS: {
  heading?: "workflow" | "training" | "system";
  items: NavItem[];
}[] = [
  { items: [OVERVIEW, REPORTS] },
  { heading: "workflow", items: WORKFLOW },
  { heading: "training", items: TRAINING },
  { heading: "system", items: SYSTEM },
];
/** Reached from the header search only, so it is not in the navigation. */
const SEARCH_HREF = "/admin/search";
/**
 * Bottom bar on phones. Accounts and settings are in the account menu there,
 * and the overview links to the reports.
 */
const TABS = [OVERVIEW, ...WORKFLOW, ...TRAINING];

function isActive(item: NavItem, pathname: string) {
  return (
    pathname === item.href ||
    (item !== OVERVIEW && pathname.startsWith(`${item.href}/`))
  );
}

/** Count badge: requests not yet contacted (red once one is past the deadline), new tutor profiles and classes to check. */
function NavBadge({
  kind,
  counts,
}: {
  kind: BadgeKind;
  counts: NavCounts | null;
}) {
  const t = useT().shell.badge;
  const count = counts?.[kind] ?? 0;
  if (!counts || !count) return null;
  const urgent = kind === "requests" && counts.overdue > 0;
  return (
    <span
      className={`${styles.navBadge} ${urgent ? styles.navBadgeUrgent : ""}`}
    >
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className={styles.srOnly}>
        {kind === "requests"
          ? t.requests(count, counts.overdue, counts.responseHours)
          : t[kind](count)}
      </span>
    </span>
  );
}

/** Visible short label; screen readers get the full page name instead. */
function NavLabel({ text, title }: { text: string; title: string }) {
  if (text === title) return <span className={styles.navLabel}>{text}</span>;
  return (
    <>
      <span className={styles.navLabel} aria-hidden="true">
        {text}
      </span>
      <span className={styles.srOnly}>{title}</span>
    </>
  );
}

function NavLink({
  item,
  variant,
  counts,
  preload,
  iconsOnly = false,
  onNavigate,
}: {
  item: NavItem;
  variant: "nav" | "tab";
  counts: NavCounts | null;
  preload: boolean;
  iconsOnly?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const names = useT().shell.pages[item.page];
  const Icon = item.icon;
  const text = names[variant];
  return (
    <IntentLink
      href={item.href}
      className={variant === "tab" ? styles.tab : styles.navLink}
      aria-current={isActive(item, pathname) ? "page" : undefined}
      title={iconsOnly || text !== names.title ? names.title : undefined}
      onClick={onNavigate}
      preload={preload && pathname !== item.href}
    >
      <Icon />
      <NavLabel text={text} title={names.title} />
      {item.badge && <NavBadge kind={item.badge} counts={counts} />}
    </IntentLink>
  );
}

/** The brand leads to the overview. */
function Brand({ className }: { className: string }) {
  return (
    <Link
      href="/admin"
      className={`${className} ${styles.brandLink}`}
      aria-label={useT().shell.home}
    >
      <BrandLockup />
    </Link>
  );
}

function Sidebar({
  toggle,
  onNavigate,
  counts,
  preload,
  iconsOnly,
}: {
  toggle?: ReactNode;
  onNavigate?: () => void;
  counts: NavCounts | null;
  preload: boolean;
  iconsOnly?: boolean;
}) {
  const t = useT().shell;
  return (
    <div className={styles.sidebarInner}>
      <div className={styles.sidebarHead}>
        <Brand className={styles.brand ?? ""} />
        {toggle}
      </div>
      <nav className={styles.nav} aria-label={t.nav.label}>
        {GROUPS.map(({ heading, items }) => (
          <div className={styles.navGroup} key={heading ?? "top"}>
            {heading && (
              <p className={styles.navHeading}>
                <span>{t.nav[heading]}</span>
              </p>
            )}
            <ul
              className={styles.navList}
              aria-label={heading && t.nav[heading]}
            >
              {items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    variant="nav"
                    counts={counts}
                    preload={preload}
                    iconsOnly={iconsOnly}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

/** The signed-in person, at the end of the header; phones show no name. */
function AccountMenu({
  operator,
  email,
  signingOut,
  onSignOut,
}: {
  operator: string;
  email: string;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const t = useT().shell.account;
  return (
    <DropdownMenu
      label={t.label}
      triggerLabel={t.trigger(operator)}
      triggerClassName={styles.account ?? ""}
      trigger={
        <>
          <span className={styles.accountInitials} aria-hidden="true">
            {initialsOf(operator)}
          </span>
          <span className={styles.accountName}>{operator}</span>
          <ChevronDownIcon size={16} className={styles.accountChevron} />
        </>
      }
      header={
        <div className={styles.accountSummary}>
          <span className={styles.avatar} aria-hidden="true">
            {initialsOf(operator)}
          </span>
          <span className={styles.accountSummaryCopy}>
            <strong>{operator}</strong>
            <span>{email}</span>
          </span>
        </div>
      }
      groups={[
        [
          {
            label: t.profile,
            icon: UserIcon,
            href: settingsTabHref("account"),
          },
          { label: t.accounts, icon: TutorsIcon, href: "/admin/accounts" },
          { label: t.settings, icon: SettingsIcon, href: "/admin/settings" },
          {
            label: t.publicSite,
            icon: ExternalLinkIcon,
            href: "/",
            newTabHint: t.newTab,
          },
        ],
        [
          {
            label: signingOut ? t.signingOut : t.signOut,
            icon: LogOutIcon,
            tone: "danger",
            onSelect: signingOut ? undefined : onSignOut,
          },
        ],
      ]}
      className={styles.accountDropdown}
    />
  );
}

export function AdminShell({
  density,
  operator,
  email,
  children,
}: {
  density: TableDensity;
  operator: string;
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const locale = useAdminLocale();
  const t = useT().shell;
  const { theme, toggleTheme } = useAdminTheme();
  const { collapsed, toggleCollapsed } = useSidebarCollapsed();
  const summary = useAdminSummary();
  // Links that are not on screen (hidden sidebar, closed drawer) do not load.
  const preload = useFreshPrefetch() === true;
  useListRows();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const converted = convertedPage(pathname);
  const openGroup = GROUPS.find(({ items }) =>
    items.some((item) => isActive(item, pathname)),
  );
  const openPage = openGroup?.items.find((item) => isActive(item, pathname));

  function closeDrawer() {
    if (drawerRef.current?.open) drawerRef.current.close();
  }

  // Close the drawer after navigating and where its button is not shown.
  useEffect(() => {
    closeDrawer();
  }, [pathname]);

  useEffect(() => {
    const query = window.matchMedia(
      "(min-width: 641px) and (max-width: 959px)",
    );
    const onChange = (event: MediaQueryListEvent) => {
      if (!event.matches) closeDrawer();
    };
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
      document.body.style.removeProperty("overflow");
    };
  }, []);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("logout failed");
      window.location.assign("/login?status=signed_out");
    } catch {
      setSignOutFailed(true);
      setSigningOut(false);
    }
  }

  return (
    // The script below may set the theme and sidebar width before hydration.
    <div
      className={styles.root}
      data-theme={theme}
      data-density={density}
      data-collapsed={collapsed || undefined}
      lang={locale}
      suppressHydrationWarning
    >
      <script
        // Runs only from the server HTML; React does not run it afterwards.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: SHELL_INIT_SCRIPT }}
      />
      <Suspense fallback={null}>
        <KeepFresh />
      </Suspense>
      <a className={styles.skip} href="#admin-main">
        {t.skip}
      </a>
      <aside
        id="admin-sidebar"
        className={styles.sidebar}
        aria-label={t.sidebar.label}
      >
        <Sidebar
          toggle={
            <button
              type="button"
              className={styles.iconButton}
              aria-label={collapsed ? t.sidebar.expand : t.sidebar.collapse}
              aria-controls="admin-sidebar"
              title={collapsed ? t.sidebar.expand : t.sidebar.collapse}
              onClick={toggleCollapsed}
            >
              <SidebarToggleIcon />
            </button>
          }
          counts={summary.counts}
          preload={preload}
          iconsOnly={collapsed}
        />
      </aside>

      <dialog
        ref={drawerRef}
        className={styles.drawer}
        aria-label={t.drawer.label}
        onClose={() => document.body.style.removeProperty("overflow")}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        <button
          type="button"
          className={`${styles.iconButton} ${styles.drawerClose}`}
          onClick={closeDrawer}
          aria-label={t.drawer.close}
        >
          <CloseIcon />
        </button>
        <Sidebar
          onNavigate={closeDrawer}
          counts={summary.counts}
          preload={preload}
        />
      </dialog>

      <div className={styles.body}>
        <header className={styles.header}>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.menuButton}`}
            aria-label={t.drawer.open}
            aria-haspopup="dialog"
            onClick={() => {
              drawerRef.current?.showModal();
              document.body.style.overflow = "hidden";
            }}
          >
            <Menu size={19} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <Brand className={styles.headerBrand ?? ""} />
          <Breadcrumb
            label={t.breadcrumb}
            group={openGroup?.heading && t.nav[openGroup.heading]}
            page={
              openPage
                ? {
                    label: t.pages[openPage.page].title,
                    href: openPage.href,
                  }
                : { label: t.search.title, href: SEARCH_HREF }
            }
            isPageOpen={!openPage || pathname === openPage.href}
            heading={converted === "settings"}
          />
          <div className={styles.headerActionsEnd}>
            <Suspense fallback={null}>
              <HeaderSearch />
            </Suspense>
            <NotificationMenu summary={summary} />
            <button
              type="button"
              className={`${styles.iconButton} ${styles.headerControl}`}
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.theme.toLight : t.theme.toDark}
            >
              <span className={styles.themeGlyph} aria-hidden="true">
                <SunIcon className={styles.sun} />
                <MoonIcon className={styles.moon} />
              </span>
            </button>
            <AccountMenu
              key={pathname}
              operator={operator}
              email={email}
              signingOut={signingOut}
              onSignOut={signOut}
            />
          </div>
        </header>
        {signOutFailed && (
          <p
            className={`${styles.message} ${styles.messageError}`}
            role="alert"
          >
            {t.account.signOutError}
          </p>
        )}
        <main
          id="admin-main"
          className={styles.main}
          tabIndex={-1}
          lang={converted ? locale : "en"}
        >
          {children}
        </main>
      </div>

      <nav className={styles.tabBar} aria-label={t.nav.label}>
        {TABS.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            variant="tab"
            counts={summary.counts}
            preload={preload}
          />
        ))}
      </nav>
    </div>
  );
}
