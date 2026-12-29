import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  accountErrorKey,
  lockedMinutes,
  parseFeeInput,
  parseSettingsTab,
  SETTINGS_TABS,
  settingsTabHref,
  WRONG_PASSWORD_ERROR,
} from "../src/features/admin/settings-page.ts";
import { PUBLIC_RESPONSE_HOURS } from "../src/features/admin/settings.ts";

test("the address picks the settings group; anything else opens the first", () => {
  for (const tab of SETTINGS_TABS) {
    const query = settingsTabHref(tab).split("?")[1] ?? "";
    assert.equal(
      parseSettingsTab(new URLSearchParams(query).get("tab") ?? undefined),
      tab,
    );
  }
  assert.equal(settingsTabHref("appearance"), "/admin/settings");
  for (const value of [undefined, "", "Account", "x", ["account", "workflow"]])
    assert.equal(parseSettingsTab(value), "appearance");
});

test("fee: whole VND with or without thousands separators", () => {
  for (const [text, amount] of [
    ["60000", 60_000],
    ["60.000", 60_000],
    ["60,000", 60_000],
    ["60 000", 60_000],
    ["60\u00a0000", 60_000],
    [" 1.000.000 ", 1_000_000],
    ["0", 0],
  ] as const)
    assert.deepEqual(parseFeeInput(text), { ok: true, amount }, text);
  for (const text of ["", "   "])
    assert.deepEqual(parseFeeInput(text), { ok: false, reason: "empty" });
  for (const text of [
    "-5000",
    "60.5",
    "60.00",
    "1.000,000",
    "6.0000",
    "60k",
    "abc",
    "1e5",
    "1.000.001",
  ])
    assert.deepEqual(
      parseFeeInput(text),
      { ok: false, reason: "invalid" },
      text,
    );
});

test("account errors: status first, wording where one status means several", () => {
  const key = (
    status: number,
    error = "",
    form: "name" | "password" = "name",
  ) => accountErrorKey(form, { status, error });
  assert.equal(key(0), "network");
  assert.equal(key(401, "Your session has expired."), "session");
  assert.equal(key(401, WRONG_PASSWORD_ERROR, "password"), "wrongPassword");
  assert.equal(key(404), "noAccount");
  assert.equal(key(422), "name");
  assert.equal(key(422, "Something new", "password"), "invalid");
  assert.equal(key(403), "invalid");
  assert.equal(key(503), "unavailable");
  assert.equal(lockedMinutes("Try again in 12 minutes."), 12);
  assert.equal(lockedMinutes("Try again later."), null);
});

test("the public deadline named on the settings page is the published one", () => {
  const landing = readFileSync(
    new URL("../src/features/landing/content.ts", import.meta.url),
    "utf8",
  );
  const promises = landing.match(/\d+ giờ/g) ?? [];
  assert.ok(promises.length);
  for (const promise of promises)
    assert.equal(promise, `${PUBLIC_RESPONSE_HOURS} giờ`);
});
