"use client";

export function getStoredAccessToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem("votechain.accessToken");
}

export function setStoredAccessToken(token: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (token) {
    window.localStorage.setItem("votechain.accessToken", token);
  } else {
    window.localStorage.removeItem("votechain.accessToken");
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}) {
  const token = getStoredAccessToken();
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...init,
    headers,
  });

  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: unknown }).error)
        : "Request failed.";
    throw new Error(message);
  }

  return data as T;
}

export async function syncCurrentUser<T = { user: { role: "ADMIN" | "VOTER"; email: string } }>() {
  const token = getStoredAccessToken();

  if (!token) {
    return null;
  }

  return apiFetch<T>("/api/auth/sync", { method: "POST" });
}
