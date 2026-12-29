"use client";
import { useSyncExternalStore } from "react";

import { SIDEBAR_COLLAPSED, SIDEBAR_KEY } from "./shell-preferences";

const EVENT = "gsnm-sidebar";
let memory = false;

function snapshot() {
  try {
    const stored = localStorage.getItem(SIDEBAR_KEY);
    return stored === null ? memory : stored === SIDEBAR_COLLAPSED;
  } catch {
    return memory;
  }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

/** Whether the desktop sidebar shows icons only; remembered in this browser. */
export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, snapshot, () => false);
  function toggleCollapsed() {
    memory = !collapsed;
    try {
      localStorage.setItem(
        SIDEBAR_KEY,
        collapsed ? "expanded" : SIDEBAR_COLLAPSED,
      );
    } catch {
      /* session memory remains available */
    }
    window.dispatchEvent(new Event(EVENT));
  }
  return { collapsed, toggleCollapsed };
}
