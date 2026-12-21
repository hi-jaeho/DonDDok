import { apiFetch } from "@/shared/api/client";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/shared/lib/auth-token";

export interface AuthUser {
  id: number;
  email: string;
  nickname: string;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  user: AuthUser;
}

export interface SignupRequest {
  email: string;
  password: string;
  nickname: string;
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    const errorObj = record.error;
    if (errorObj && typeof errorObj === "object") {
      const errRecord = errorObj as Record<string, unknown>;
      if (typeof errRecord.message === "string" && errRecord.message.trim()) {
        return errRecord.message;
      }
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
  }
  return fallback;
}

function unwrapData<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in body) {
    const wrapped = (body as { data?: unknown }).data;
    if (wrapped !== undefined && wrapped !== null) {
      return wrapped as T;
    }
  }
  return body as T;
}

export async function loginRequest(email: string, password: string): Promise<LoginResponse> {
  const response = await apiFetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok || data?.success === false) {
    throw new Error(extractErrorMessage(data, "로그인에 실패했습니다."));
  }

  const payload = unwrapData<Partial<LoginResponse> | null>(data);
  if (
    typeof payload?.token !== "string" ||
    !payload.token.trim() ||
    payload.tokenType !== "Bearer"
  ) {
    throw new Error("서버에서 유효한 로그인 토큰을 받지 못했습니다.");
  }

  const loginData = payload as LoginResponse;
  setAccessToken(loginData.token);
  return loginData;
}

export async function signupRequest(payload: SignupRequest): Promise<AuthUser> {
  const response = await apiFetch("/api/v1/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok || data?.success === false) {
    throw new Error(extractErrorMessage(data, "회원가입에 실패했습니다."));
  }

  return unwrapData<AuthUser>(data);
}

export async function checkEmailDuplicateRequest(email: string): Promise<boolean> {
  const params = new URLSearchParams({ email: email.trim() });
  const response = await apiFetch(`/api/v1/auth/check-email?${params.toString()}`, {
    method: "GET",
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok || data?.success === false) {
    throw new Error(extractErrorMessage(data, "이메일 중복 확인 중 오류가 발생했습니다."));
  }

  const payload = unwrapData<{ exists?: unknown } | null>(data);
  if (typeof payload?.exists !== "boolean") {
    throw new Error("이메일 중복 확인 응답을 읽을 수 없습니다.");
  }

  return payload.exists;
}

export async function logoutRequest(): Promise<void> {
  const token = getAccessToken();
  try {
    await apiFetch("/api/v1/auth/logout", {
      method: "POST",
    });
  } catch {
    // JWT 방식은 서버 응답이 실패해도 클라이언트 토큰을 삭제해 로그아웃 처리
  } finally {
    if (getAccessToken() === token) {
      clearAccessToken();
    }
  }
}