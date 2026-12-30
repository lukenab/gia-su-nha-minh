import { useEffect } from "react";

import {
  ROWS_COOKIE,
  adminCookie,
  rowsForHeight,
} from "@/features/admin/preferences";

/**
 * Tells the server how many rows suit this window. A list already on screen
 * keeps its rows; the next one opened uses the new number.
 */
export function useListRows() {
  useEffect(() => {
    let saved = 0;
    let timer: number | undefined;
    const save = () => {
      const rows = rowsForHeight(window.innerHeight);
      if (rows === saved) return;
      saved = rows;
      document.cookie = adminCookie(
        ROWS_COOKIE,
        String(rows),
        window.location.protocol === "https:",
      );
    };
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 200);
    };
    save();
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);
}
