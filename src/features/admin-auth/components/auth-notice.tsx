"use client";

import { useEffect, useState, type ReactNode } from "react";

import { AuthToast } from "./auth-toast";

/**
 * Message shown after a redirect (for example a failed Google sign-in).
 * The `error` and `status` query parameters are removed from the address bar
 * once it is shown, so reloading the page does not bring it back. It makes
 * room when a form is sent, because that brings its own answer.
 */
export function AuthNotice({
  tone,
  title,
  children,
}: {
  tone: "error" | "ok";
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const close = () => setOpen(false);
    document.addEventListener("submit", close);
    const url = new URL(window.location.href);
    if (url.searchParams.has("error") || url.searchParams.has("status")) {
      url.searchParams.delete("error");
      url.searchParams.delete("status");
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search + url.hash,
      );
    }
    return () => document.removeEventListener("submit", close);
  }, []);

  if (!open) return null;
  return (
    <AuthToast tone={tone} title={title} onClose={() => setOpen(false)}>
      {children}
    </AuthToast>
  );
}
