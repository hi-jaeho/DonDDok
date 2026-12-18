import { clearAccessToken, getAccessToken } from "../lib/auth-token";

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  { auth = true }: { auth?: boolean } = {},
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

  if (response.status === 401 && token && getAccessToken() === token) {
    clearAccessToken();
  }

  return response;
}
