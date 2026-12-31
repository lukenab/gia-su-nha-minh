/*
 * Shell choices kept in this browser: theme and collapsed sidebar. The rules
 * live here once, for React and for the script that runs before first paint.
 */
export const THEME_KEY = "gsnm-admin-theme";
export const SIDEBAR_KEY = "gsnm-admin-sidebar";
export const SIDEBAR_COLLAPSED = "collapsed";

export type ThemePreference = "light" | "dark" | "system";

/** Null when nothing valid is stored. */
export function parseThemePreference(
  value: string | null,
): ThemePreference | null {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : null;
}

export function resolveTheme(preference: ThemePreference, deviceDark: boolean) {
  return preference === "dark" || (preference === "system" && deviceDark)
    ? "dark"
    : "light";
}

/**
 * Runs while the browser parses the server HTML, as a child of the shell
 * root: sets the stored theme and sidebar width on it before anything is
 * painted. React then hydrates with its default and settles on the same
 * values, so nothing visibly changes.
 */
export const SHELL_INIT_SCRIPT = initScript(
  `if(localStorage.getItem("${SIDEBAR_KEY}")==="${SIDEBAR_COLLAPSED}")r.setAttribute("data-collapsed","true")`,
);

/** Only the theme, for the tutor area, whose sidebar is always open. */
export const THEME_INIT_SCRIPT = initScript("");

function initScript(more: string) {
  return `(function(r){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))r.setAttribute("data-theme","dark");${more}}catch(e){}})(document.currentScript.parentElement)`;
}
