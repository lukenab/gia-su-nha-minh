"use client";
import { useSyncExternalStore } from "react";

import {
  parseThemePreference,
  resolveTheme,
  THEME_KEY,
  type ThemePreference,
} from "./shell-preferences";

export type { ThemePreference };

const EVENT = "gsnm-theme";
/** Used when nothing is stored (or storage is blocked). */
let memory: ThemePreference = "light";

function preferenceSnapshot(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_KEY)) ?? memory;
  } catch {
    return memory;
  }
}
function snapshot() {
  return resolveTheme(
    preferenceSnapshot(),
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
}
function subscribe(callback: () => void) {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  query.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
    query.removeEventListener("change", callback);
  };
}

/** Light (default), dark or follow the device; remembered in this browser. */
export function setThemePreference(preference: ThemePreference) {
  memory = preference;
  try {
    localStorage.setItem(THEME_KEY, preference);
  } catch {
    /* session memory remains available */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useAdminTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    snapshot,
    () => "light" as const,
  );
  const preference = useSyncExternalStore(
    subscribe,
    preferenceSnapshot,
    () => "light" as const,
  );
  function toggleTheme() {
    setThemePreference(theme === "dark" ? "light" : "dark");
  }
  return { theme, preference, toggleTheme, setPreference: setThemePreference };
}
