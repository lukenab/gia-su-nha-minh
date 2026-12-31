import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

import { passwordProblem } from "../src/features/admin-auth/server/password.ts";
import {
  parseThemePreference,
  resolveTheme,
  SHELL_INIT_SCRIPT,
  SIDEBAR_KEY,
  THEME_KEY,
} from "../src/features/admin/components/shell-preferences.ts";
import { authErrorText } from "../src/features/admin/i18n/auth-errors.ts";
import {
  adminLocaleCookie,
  parseAdminLocale,
} from "../src/features/admin/i18n/locale.ts";
import { adminMessages } from "../src/features/admin/i18n/messages/index.ts";
import { relativeTime } from "../src/features/admin/i18n/relative-time.ts";
import { convertedPage } from "../src/features/admin/i18n/routes.ts";
import {
  adminCookie,
  parseTableDensity,
  reportHref,
  reportRange,
  reportView,
} from "../src/features/admin/preferences.ts";
import { initialsOf } from "../src/features/admin/settings-page.ts";

test("language: Vietnamese unless a known language is stored", () => {
  assert.equal(parseAdminLocale("en"), "en");
  assert.equal(parseAdminLocale("vi"), "vi");
  for (const value of [undefined, null, "", "EN", "fr", "en; x"])
    assert.equal(parseAdminLocale(value), "vi");
});

test("language cookie: admin only, one year, Secure only on https", () => {
  assert.equal(
    adminLocaleCookie("en", true),
    "gsnm-admin-lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure",
  );
  assert.ok(!adminLocaleCookie("vi", false).includes("Secure"));
});

/** Every text as [path, text]; functions are called with numbers. */
function texts(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function")
    return [[path, String((value as (...n: number[]) => string)(3, 2, 48))]];
  return Object.entries(value as object).flatMap(([key, child]) =>
    texts(child, `${path}.${key}`),
  );
}

test("both languages have the same keys and no empty text", () => {
  const vi = texts(adminMessages.vi);
  const en = texts(adminMessages.en);
  assert.deepEqual(
    vi.map(([path]) => path).sort(),
    en.map(([path]) => path).sort(),
  );
  for (const [path, text] of [...vi, ...en]) assert.ok(text.trim(), path);
  // The service never matches people automatically, so no text may say so;
  // only the theme can follow the device automatically.
  for (const [path, text] of [...vi, ...en])
    if (!path.startsWith(".settings.appearance.theme."))
      assert.doesNotMatch(text, /automatic|tự động/i, path);
});

test("request badge uses the configured deadline, only when it is passed", () => {
  const { vi, en } = adminMessages;
  assert.equal(vi.shell.badge.requests(3, 0, 48), "3 chưa liên hệ");
  assert.match(vi.shell.badge.requests(3, 1, 48), /1 đã quá 48 giờ/);
  assert.match(en.shell.badge.requests(3, 1, 12), /1 past 12 hours/);
});

test("display choices fall back to the defaults and shape the report address", () => {
  assert.equal(parseTableDensity("compact"), "compact");
  for (const value of [undefined, "", "dense"])
    assert.equal(parseTableDensity(value), "standard");
  // The address wins; without one the period chosen in settings applies.
  assert.equal(reportRange(undefined, "7d"), "7d");
  assert.equal(reportRange("90d", "7d"), "90d");
  assert.equal(reportView("classes"), "classes");
  for (const value of [undefined, "", "x"])
    assert.equal(reportView(value), "matching");
  assert.equal(reportHref("matching", "7d", "7d"), "/admin/reports");
  assert.equal(
    reportHref("classes", "30d", "7d"),
    "/admin/reports?view=classes&range=30d",
  );
  assert.equal(
    adminCookie("gsnm-admin-range", "7d", false),
    "gsnm-admin-range=7d; Path=/admin; Max-Age=31536000; SameSite=Lax",
  );
});

test("sign-in errors are shown in the chosen language", () => {
  const { errors } = adminMessages.vi.auth;
  const text = (error?: string) => authErrorText(error, errors);
  assert.equal(text("The email or password is incorrect."), errors.wrong);
  assert.match(
    text(
      "Too many failed sign-ins. Try again in 12 minutes or reset your password.",
    ),
    /sau 12 phút/,
  );
  assert.equal(text(passwordProblem("ngắn")!), errors.tooShort);
  assert.equal(text(passwordProblem("a".repeat(129))!), errors.tooLong);
  assert.equal(text(passwordProblem("1".repeat(12))!), errors.tooEasy);
  assert.equal(
    text(passwordProblem("xin chào tra 2026", "tra@example.com")!),
    errors.containsEmail,
  );
  assert.equal(text("This account is suspended."), errors.suspended);
  assert.equal(text("network"), errors.network);
  for (const unknown of [undefined, "Something else"])
    assert.equal(text(unknown), errors.unavailable);
});

test("avatar letters come from the first and last word", () => {
  assert.equal(initialsOf("Nguyễn Thanh Trà"), "NT");
  assert.equal(initialsOf(" trà "), "TR");
});

test("only translated pages get a header title and the chosen language", () => {
  assert.equal(convertedPage("/admin/settings"), "settings");
  assert.equal(convertedPage("/admin"), "overview");
  assert.equal(convertedPage("/admin/reports"), "reports");
  assert.equal(convertedPage("/admin/accounts/abc"), "accounts");
  for (const path of ["/admin/search", "/admin/settings/x"])
    assert.equal(convertedPage(path), null);
});

test("relative time follows the language", () => {
  const now = Date.parse("2026-12-29T10:00:00Z");
  const at = (iso: string) => [
    relativeTime(iso, "vi", now),
    relativeTime(iso, "en", now),
  ];
  assert.deepEqual(at("2026-12-29T09:55:00Z"), [
    "5 phút trước",
    "5 minutes ago",
  ]);
  assert.deepEqual(at("2026-12-29T07:00:00Z"), ["3 giờ trước", "3 hours ago"]);
  assert.deepEqual(at("2026-12-26T10:00:00Z"), ["3 ngày trước", "3 days ago"]);
});

test("theme: light by default, system follows the device", () => {
  assert.equal(parseThemePreference("system"), "system");
  assert.equal(parseThemePreference(null), null);
  assert.equal(parseThemePreference("blue"), null);
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("light", true), "light");
});

test("the script before first paint agrees with the React rules", () => {
  for (const stored of [null, "light", "dark", "system", "blue"])
    for (const deviceDark of [true, false])
      for (const sidebar of [null, "collapsed", "expanded"]) {
        const attributes: Record<string, string> = { "data-theme": "light" };
        vm.runInNewContext(SHELL_INIT_SCRIPT, {
          localStorage: {
            getItem: (key: string) =>
              key === THEME_KEY ? stored : key === SIDEBAR_KEY ? sidebar : null,
          },
          matchMedia: () => ({ matches: deviceDark }),
          document: {
            currentScript: {
              parentElement: {
                setAttribute: (name: string, value: string) => {
                  attributes[name] = value;
                },
              },
            },
          },
        });
        assert.equal(
          attributes["data-theme"],
          resolveTheme(parseThemePreference(stored) ?? "light", deviceDark),
          `${stored}, device dark: ${deviceDark}`,
        );
        assert.equal(
          attributes["data-collapsed"],
          sidebar === "collapsed" ? "true" : undefined,
        );
      }
  // Blocked storage must not break the page.
  assert.doesNotThrow(() =>
    vm.runInNewContext(SHELL_INIT_SCRIPT, {
      document: { currentScript: { parentElement: null } },
    }),
  );
});

function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const full = hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex;
    const [r, g, blue] = [1, 3, 5].map((at) => {
      const c = Number.parseInt(full.slice(at, at + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * blue!;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

test("text on primary buttons and the avatar has a contrast of 4.5:1", () => {
  const read = (file: string) =>
    readFileSync(new URL(`../src/features/${file}`, import.meta.url), "utf8");
  const admin = read("admin/components/admin.module.css");
  const values = (css: string, name: string) =>
    [...css.matchAll(new RegExp(`${name}: (#[0-9a-f]+);`, "g"))].map(
      (match) => match[1]!,
    );
  const text = values(admin, "--on-primary-solid");
  const fills = values(admin, "--primary-solid");
  const hovers = values(admin, "--primary-solid-hover");
  const avatars = values(admin, "--avatar");
  // Light first, then dark.
  for (const list of [text, fills, hovers, avatars])
    assert.equal(list.length, 2);
  for (const theme of [0, 1]) {
    assert.ok(contrast(text[theme]!, fills[theme]!) >= 4.5);
    assert.ok(contrast(text[theme]!, hovers[theme]!) >= 4.5);
    assert.ok(contrast("#fff", avatars[theme]!) >= 4.5);
  }
  const auth = read("admin-auth/components/auth.module.css");
  for (const name of ["--button", "--button-hover"])
    assert.ok(contrast("#fff", values(auth, name)[0]!) >= 4.5);
});

test("public pages do not load the admin font", () => {
  const src = new URL("../src/", import.meta.url);
  for (const file of [
    "shared/brand/brand-lockup.tsx",
    "features/admin-auth/components/auth-layout.tsx",
    "features/accounts/components/portal-layout.tsx",
    "features/landing/components/site-shell.tsx",
  ])
    assert.doesNotMatch(
      readFileSync(new URL(file, src), "utf8"),
      /@\/features\/admin\/fonts/,
      file,
    );
});

test("tabs show which one was clicked before the records arrive", () => {
  const read = (path: string) =>
    readFileSync(
      new URL(`../src/features/admin/components/${path}`, import.meta.url),
      "utf8",
    );
  for (const [component, css] of [
    ["list-view.tsx", "list.module.css"],
    ["settings-rail.tsx", "settings.module.css"],
  ] as const) {
    assert.match(read(component), /<LinkPending \/>\s*<\/IntentLink>/);
    assert.match(read(css), /:has\(\[data-pending\]\)/);
  }
});
