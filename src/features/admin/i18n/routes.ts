import type { AdminMessages } from "./messages/index.ts";

export type AdminPageKey = keyof AdminMessages["shell"]["pages"];

/**
 * Pages whose content is translated. For these the shell shows the page title
 * as the `h1` in the header breadcrumb and marks <main> with the chosen language; the
 * page itself must not render an `h1`. Every other page is still English and
 * keeps its own `h1`. To convert a page, translate it and add its path here.
 */
const CONVERTED_PAGES: ReadonlyMap<string, AdminPageKey> = new Map([
  ["/admin/settings", "settings"],
]);

/** The page's key when its content is translated, otherwise null. */
export function convertedPage(pathname: string): AdminPageKey | null {
  return CONVERTED_PAGES.get(pathname) ?? null;
}
