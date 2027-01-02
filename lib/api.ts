// The admin API (mashintoch-server, docs/ADMIN.md). The session is an
// HttpOnly cookie only that API can read; nothing is stored here.

const origin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "").origin;
  } catch {
    return "";
  }
})();
const BASE = `${origin}/api/v1/admin`;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const SIGNED_OUT = "admin-signed-out";

// Set by components/reauth.tsx: asks for the password or Google, and answers
// whether it was given.
let confirmIdentity: (() => Promise<boolean>) | null = null;
export const setConfirmIdentity = (fn: typeof confirmIdentity) => {
  confirmIdentity = fn;
};

async function call<T>(method: string, path: string, body?: unknown, retried = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: "include",
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Can't reach the API. Check your connection and that the API allows this site (ADMIN_ORIGINS).");
  }
  const json = await res.json().catch(() => null);
  if (res.ok) return json?.data as T;
  const error = new ApiError(res.status, json?.error?.code ?? "HTTP_ERROR", json?.error?.message ?? `Request failed (${res.status})`);
  // Destructive actions need a check from the last 10 minutes. Nothing was
  // done yet, so once confirmed the same call goes again.
  if (error.code === "REAUTH_REQUIRED" && !retried && confirmIdentity) {
    if (await confirmIdentity()) return call<T>(method, path, body, true);
    throw new ApiError(403, "REAUTH_REQUIRED", "Not done: it needs your password or Google first.");
  }
  // The session ended (idle, 8 hours, signed out elsewhere, role removed).
  if (!path.startsWith("/auth/") && (error.code === "UNAUTHENTICATED" || error.message === "Admins only")) window.dispatchEvent(new Event(SIGNED_OUT));
  throw error;
}

export const api = {
  get: <T,>(path: string) => call<T>("GET", path),
  post: <T,>(path: string, body: unknown = {}) => call<T>("POST", path, body),
  patch: <T,>(path: string, body: unknown) => call<T>("PATCH", path, body),
  delete: <T,>(path: string) => call<T>("DELETE", path),
};

export const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong");

export const query = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
};
