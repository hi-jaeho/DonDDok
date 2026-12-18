import { apiFetch } from "@/shared/api/client";
import type {
  BasicUserInfo,
  PasswordChangePayload,
  UserSettings,
  UserSettingsPatch,
} from "./types";

export async function getMyBasicInfoRequest(): Promise<BasicUserInfo> {
  const response = await apiFetch("/api/v1/users/me", {
    method: "GET",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "기본 회원 정보를 불러오지 못했습니다.");
  }

  return {
    id: data?.id,
    email: data?.email ?? "",
    nickname: data?.nickname ?? "",
    createdAt: data?.createdAt ?? "",
  };
}

export async function changePasswordRequest(
  payload: PasswordChangePayload
): Promise<string> {
  const response = await apiFetch("/api/v1/users/me/password", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "비밀번호 변경에 실패했습니다.");
  }

  return data?.message ?? "비밀번호가 변경되었습니다.";
}

export async function getUserSettingsRequest(): Promise<UserSettings> {
  const response = await apiFetch("/api/v1/users/me/settings", {
    method: "GET",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "알림 및 오디오 설정을 불러오지 못했습니다.");
  }

  return {
    pushEnabled: Boolean(data?.pushEnabled ?? true),
    communityAlertEnabled: Boolean(data?.communityAlertEnabled ?? true),
    portfolioAlertEnabled: Boolean(data?.portfolioAlertEnabled ?? true),
    soundEnabled: Boolean(data?.soundEnabled ?? true),
  };
}

export async function updateUserSettingsRequest(
  patch: UserSettingsPatch
): Promise<UserSettings> {
  const response = await apiFetch("/api/v1/users/me/settings", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message ?? "설정 저장에 실패했습니다.");
  }

  return {
    pushEnabled: Boolean(data?.pushEnabled ?? true),
    communityAlertEnabled: Boolean(data?.communityAlertEnabled ?? true),
    portfolioAlertEnabled: Boolean(data?.portfolioAlertEnabled ?? true),
    soundEnabled: Boolean(data?.soundEnabled ?? true),
  };
}