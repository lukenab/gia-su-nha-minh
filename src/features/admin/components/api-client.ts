import { WRONG_PASSWORD_ERROR } from "@/features/admin/settings-page";

export type ApiResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string };

/**
 * JSON call to /api/admin/*. An expired session (401) sends the person back
 * to the login page; a wrong current password is also a 401 but stays here.
 */
export async function sendAdminJson(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ApiResult> {
  try {
    const response = await fetch(url, {
      method,
      ...(method !== "GET" && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    if (response.status === 401 && data.error !== WRONG_PASSWORD_ERROR) {
      window.location.assign(
        `/login?next=${encodeURIComponent(
          window.location.pathname + window.location.search,
        )}`,
      );
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error:
          typeof data.error === "string"
            ? data.error
            : "Could not save the changes. Please try again.",
      };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Could not reach the server. Check your connection and try again.",
    };
  }
}
