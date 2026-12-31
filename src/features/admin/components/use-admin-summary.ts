"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { AdminNotification } from "@/features/admin/types";

export type NavCounts = {
  requests: number;
  overdue: number;
  tutors: number;
  /** Open classes that need attention. */
  classes: number;
  /** Contact deadline (hours) that `overdue` was counted against. */
  responseHours: number;
};
export type AdminSummary = {
  items: AdminNotification[] | null;
  counts: NavCounts | null;
  failed: boolean;
  reload: () => void;
};

const REFRESH_EVENT = "gsnm-admin-summary";

/** For changes that move the counts without leaving the page. */
export function refreshAdminSummary() {
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

type Payload = { items: AdminNotification[]; counts: NavCounts };

async function fetchSummary(): Promise<Payload | null> {
  try {
    const response = await fetch("/api/admin/notifications", {
      cache: "no-store",
    });
    return response.ok ? ((await response.json()) as Payload) : null;
  } catch {
    return null;
  }
}

/**
 * Header notifications and sidebar badges from one request, refreshed on
 * every navigation (after a status change the counts are current again).
 */
export function useAdminSummary(): AdminSummary {
  const pathname = usePathname();
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(() => {
    void fetchSummary().then((loaded) => {
      if (loaded) setData(loaded);
      setFailed(!loaded);
    });
  }, []);

  useEffect(reload, [reload, pathname]);
  useEffect(() => {
    window.addEventListener(REFRESH_EVENT, reload);
    return () => window.removeEventListener(REFRESH_EVENT, reload);
  }, [reload]);

  return {
    items: data?.items ?? null,
    counts: data?.counts ?? null,
    failed,
    reload,
  };
}
