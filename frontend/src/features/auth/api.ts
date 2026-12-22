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

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function loginRequest(email: string, password: string): Promise<LoginResponse> {
  const response = await apiFetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message ?? "로그인에 실패했습니다.", response.status);
  }

  if (
    typeof data?.token !== "string" ||
    !data.token.trim() ||
    data.tokenType !== "Bearer"
  ) {
    throw new ApiError("서버에서 유효한 로그인 토큰을 받지 못했습니다.", response.status);
  }

  const loginData = data as LoginResponse;
  setAccessToken(loginData.token);
  return loginData;
}

export async function signupRequest(payload: SignupRequest): Promise<AuthUser> {
  const response = await apiFetch("/api/v1/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message ?? "회원가입에 실패했습니다.", response.status);
  }

  return data as AuthUser;
}

export async function checkEmailDuplicateRequest(email: string): Promise<boolean> {
  const params = new URLSearchParams({ email: email.trim() });
  const response = await apiFetch(`/api/v1/auth/check-email?${params.toString()}`, {
    method: "GET",
  }, { auth: false });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message ?? "이메일 중복 확인 중 오류가 발생했습니다.", response.status);
  }

  if (typeof data?.exists !== "boolean") {
    throw new ApiError("이메일 중복 확인 응답을 읽을 수 없습니다.", response.status);
  }

  return data.exists;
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