    import { clearAccessToken, getAccessToken } from "../lib/auth-token";

    const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8080";

    export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const token = getAccessToken();
    const headers = new Headers(init.headers);

    if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers,
    });

    if (response.status === 401) {
        clearAccessToken();
    }

    return response;
    }