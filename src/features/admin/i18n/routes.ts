import type { AdminLocale } from "./locale.ts";
import type { AdminMessages } from "./messages/index.ts";

export type AdminPageKey = keyof AdminMessages["shell"]["pages"];

/**
 * Pages whose content is translated. For these the shell marks <main> with
 * the chosen language; every other page is still English. Each page has its
 * own `h1`, except settings, whose title in the header breadcrumb is the
 * `h1`. To convert a page, translate it and add its path here.
 */
const CONVERTED_PAGES: readonly [RegExp, AdminPageKey][] = [
  [/^\/admin$/, "overview"],
  [/^\/admin\/reports$/, "reports"],
  [/^\/admin\/settings$/, "settings"],
  [/^\/admin\/requests(\/[^/]+(\/match)?)?$/, "requests"],
  [/^\/admin\/tutors(\/[^/]+)?$/, "tutors"],
  [/^\/admin\/connections(\/[^/]+)?$/, "connections"],
  [/^\/admin\/classes(\/[^/]+)?$/, "classes"],
  [/^\/admin\/accounts(\/[^/]+)?$/, "accounts"],
];

/** The page's key when its content is translated, otherwise null. */
export function convertedPage(pathname: string): AdminPageKey | null {
  return CONVERTED_PAGES.find(([path]) => path.test(pathname))?.[1] ?? null;
}

/**
 * Language of the page content: English until the page is converted. Pages of
 * learners and tutors are all translated.
 */
export function pageLocale(pathname: string, locale: AdminLocale) {
  return convertedPage(pathname) || !pathname.startsWith("/admin")
    ? locale
    : "en";
}
