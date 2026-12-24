export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
export const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_BASE_URL ?? "ws://localhost:8000";

const TOKEN_STORAGE_KEY = "edux_access_token";
const CSRF_STORAGE_KEY = "edux_csrf_token";
const OFFLINE_QUEUE_KEY = "edux_offline_progress_queue_v1";

export function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match?.[2] ? decodeURIComponent(match[2]) : "";
}

export function setClientSessionTokens(accessToken: string, csrfToken: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  window.sessionStorage.setItem(CSRF_STORAGE_KEY, csrfToken);
}

export function clearClientSessionTokens(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
}

export function getStoredAccessToken(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? "";
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers ?? {});
  const token = getStoredAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const csrf =
    readCookie("edux_csrf") ||
    (typeof window !== "undefined" ? window.sessionStorage.getItem(CSRF_STORAGE_KEY) ?? "" : "");
  if (csrf && !headers.has("X-CSRF-Token")) {
    headers.set("X-CSRF-Token", csrf);
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { detail?: string; errors?: Array<{ field: string; message: string }> };
      if (errJson.errors?.length) {
        detail = errJson.errors.map((e) => `${e.field}: ${e.message}`).join("; ");
      } else if (typeof errJson.detail === "string") {
        detail = errJson.detail;
      }
    } catch {
      // keep default sanitized message
    }
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as T;
}

export interface QueuedProgressItem {
  lessonId: string;
  payload: Record<string, unknown>;
  queuedAt: number;
}

export function enqueueOfflineProgress(lessonId: string, payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    const list: QueuedProgressItem[] = raw ? (JSON.parse(raw) as QueuedProgressItem[]) : [];
    list.push({ lessonId, payload, queuedAt: Date.now() });
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list.slice(-40)));
  } catch {
    // ignore storage quota failure
  }
}

export async function flushOfflineProgressQueue(): Promise<number> {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!raw) return 0;
  let list: QueuedProgressItem[] = [];
  try {
    list = JSON.parse(raw) as QueuedProgressItem[];
  } catch {
    window.localStorage.removeItem(OFFLINE_QUEUE_KEY);
    return 0;
  }
  if (list.length === 0) return 0;

  const remaining: QueuedProgressItem[] = [];
  let flushed = 0;
  for (const item of list) {
    try {
      await apiFetch(`/api/v1/lessons/${item.lessonId}/progress`, {
        method: "POST",
        body: JSON.stringify(item.payload),
      });
      flushed += 1;
    } catch {
      remaining.push(item);
    }
  }
  if (remaining.length === 0) {
    window.localStorage.removeItem(OFFLINE_QUEUE_KEY);
  } else {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  }
  return flushed;
}
