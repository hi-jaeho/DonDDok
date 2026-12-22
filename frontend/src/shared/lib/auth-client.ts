"use client";

import { clearAccessToken, getAccessToken } from "@/shared/lib/auth-token";

export async function apiRequest(input: string, init?: RequestInit) {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(input, { ...init, headers });

  if (res.status === 401 && !input.includes("/api/v1/auth/logout")) {
    clearAccessToken();
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
  }

  return res;
}

export async function logoutAndRedirect() {
  try {
    await apiRequest("/api/v1/auth/logout", { method: "POST" });
  } finally {
    clearAccessToken();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }
}