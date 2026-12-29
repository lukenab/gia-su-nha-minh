import type { AdminLocale } from "./locale.ts";
import type { AdminMessages } from "./messages/index.ts";

export type AdminPageKey = keyof AdminMessages["shell"]["pages"];

/**
 * Pages whose content is translated. For these the shell marks <main> with
 * the chosen language, and shows a list page's title as the `h1` in the
 * header breadcrumb, so that page must not render its own. Record pages keep
 * an `h1` with the record's name. Every other page is still English and keeps
 * its own `h1`. To convert a page, translate it and add its path here.
 */
const CONVERTED_PAGES: readonly [RegExp, AdminPageKey][] = [
  [/^\/admin\/settings$/, "settings"],
  [/^\/admin\/requests(\/[^/]+(\/match)?)?$/, "requests"],
  [/^\/admin\/tutors(\/[^/]+)?$/, "tutors"],
  [/^\/admin\/connections(\/[^/]+)?$/, "connections"],
];

/** The page's key when its content is translated, otherwise null. */
export function convertedPage(pathname: string): AdminPageKey | null {
  return CONVERTED_PAGES.find(([path]) => path.test(pathname))?.[1] ?? null;
}

/** Language of the page content: English until the page is converted. */
export function pageLocale(pathname: string, locale: AdminLocale) {
  return convertedPage(pathname) ? locale : "en";
}
