import { apiFetch } from "@/shared/api/client";
import { setAccessToken } from "@/shared/lib/auth-token";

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

export async function loginRequest(email: string, password: string): Promise<LoginResponse> {
  const response = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "로그인에 실패했습니다.");
  }

  const loginData = data as LoginResponse;
  setAccessToken(loginData.token);
  return loginData;
}

export async function signupRequest(payload: SignupRequest): Promise<AuthUser> {
  const response = await apiFetch("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "회원가입에 실패했습니다.");
  }

  return data as AuthUser;
}