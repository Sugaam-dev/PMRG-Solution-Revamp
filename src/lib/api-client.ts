export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, requestId?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export function getCookieValue(name: string): string {
  if (typeof document === "undefined") return "";
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return "";
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  _retriedAfterRefresh?: boolean;
};

let inflightRefresh: Promise<boolean> | null = null;
let lastSyncRevisionCheckAt = 0;

export function getLastSyncRevisionCheckAt(): number {
  return lastSyncRevisionCheckAt;
}

export async function refreshAccessToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (inflightRefresh) return inflightRefresh;
  inflightRefresh = (async () => {
    try {
      const headers = new Headers({ Accept: "application/json", "Content-Type": "application/json" });
      const csrf = getCookieValue("pmrg_csrf");
      if (csrf) {
        headers.set("X-CSRF-Token", csrf);
      }
      const res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        headers,
        body: "{}",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        window.dispatchEvent(new Event("pmrg:unauthorized"));
        return false;
      }
      return res.ok;
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();
  return inflightRefresh;
}

export async function checkSyncRevision(
  lastEtag: string | null,
  retried = false
): Promise<{ changed: boolean; etag: string | null }> {
  if (typeof window === "undefined") {
    return { changed: false, etag: lastEtag };
  }
  lastSyncRevisionCheckAt = Date.now();
  const headers = new Headers({ Accept: "application/json" });
  if (lastEtag) {
    headers.set("If-None-Match", lastEtag);
  }
  const res = await fetch("/api/v1/sync/revision", {
    method: "GET",
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  if (res.status === 304) {
    return { changed: false, etag: lastEtag };
  }
  if (res.status === 401 && !retried) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return checkSyncRevision(lastEtag, true);
    }
    window.dispatchEvent(new Event("pmrg:unauthorized"));
    return { changed: false, etag: lastEtag };
  }
  if (res.status === 401 || res.status === 403) {
    window.dispatchEvent(new Event("pmrg:unauthorized"));
    return { changed: false, etag: lastEtag };
  }
  if (!res.ok) {
    return { changed: false, etag: lastEtag };
  }
  const nextEtag = res.headers.get("etag") || null;
  const changed = Boolean(lastEtag && nextEtag && nextEtag !== lastEtag);
  return { changed, etag: nextEtag || lastEtag };
}

export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { _retriedAfterRefresh = false, ...fetchInit } = options;
  const method = (fetchInit.method || "GET").toUpperCase();
  const headers = new Headers(fetchInit.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let body: BodyInit | undefined;
  if (fetchInit.body !== undefined) {
    if (fetchInit.body instanceof FormData || typeof fetchInit.body === "string" || fetchInit.body instanceof Blob) {
      body = fetchInit.body;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(fetchInit.body);
    }
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCookieValue("pmrg_csrf");
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const url = path.startsWith("/api/v1") ? path : `/api/v1${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...fetchInit,
    method,
    headers,
    body,
    credentials: "same-origin",
    cache: "no-store",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const isAuthEndpoint =
    url.endsWith("/auth/login") || url.endsWith("/auth/refresh") || url.endsWith("/auth/logout");

  if (res.status === 401 && !_retriedAfterRefresh && !isAuthEndpoint && typeof window !== "undefined") {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, _retriedAfterRefresh: true });
    }
  }

  let data: unknown = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && !url.endsWith("/auth/me") && !url.endsWith("/auth/login")) {
      window.dispatchEvent(new Event("pmrg:unauthorized"));
    }
    const errObj = (data && typeof data === "object" && "error" in data ? (data as { error?: Record<string, unknown> }).error : null) || {};
    const code = typeof errObj.code === "string" ? errObj.code : `HTTP_${res.status}`;
    const message = typeof errObj.message === "string" ? errObj.message : `Request failed with status ${res.status}`;
    const requestId = typeof errObj.request_id === "string" ? errObj.request_id : undefined;
    throw new ApiError(res.status, code, message, requestId, errObj.details);
  }

  return data as T;
}

export async function uploadRawFile(signedUploadUrl: string, file: File): Promise<void> {
  const res = await fetch(signedUploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
    credentials: signedUploadUrl.startsWith("/") ? "same-origin" : "omit",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(res.status, "UPLOAD_FAILED", `File upload failed with status ${res.status}`);
  }
}
