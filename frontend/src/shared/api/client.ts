import { clearAccessToken, getAccessToken } from "../lib/auth-token";

let isHandlingUnauthorized = false;

export interface ApiFetchOptions {
  auth?: boolean;
  redirectOnUnauthorized?: boolean;
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  { auth = true, redirectOnUnauthorized = false }: ApiFetchOptions = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = auth && !headers.has("Authorization") ? getAccessToken() : null;

  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...init,
    headers,
  });

  if (response.status === 401 && auth) {
    clearAccessToken();

    if (
      redirectOnUnauthorized &&
      typeof window !== "undefined" &&
      !isHandlingUnauthorized &&
      !window.location.pathname.startsWith("/login")
    ) {
      isHandlingUnauthorized = true;
      window.location.href = "/login";
    }
  }

  return response;
}

export async function logoutAndRedirect(): Promise<void> {
  try {
    await apiFetch("/api/v1/auth/logout", { method: "POST" }, { auth: true });
  } catch {
    // 로그아웃 API 실패/만료여도 로컬 세션은 정리
  } finally {
    clearAccessToken();
    if (typeof window !== "undefined") {
      isHandlingUnauthorized = true;
      window.location.href = "/login";
    }
  }
}