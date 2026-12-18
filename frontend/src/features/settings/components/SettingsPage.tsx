"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken } from "@/shared/lib/auth-token";
import {
  changePasswordRequest,
  getMyBasicInfoRequest,
  getUserSettingsRequest,
  updateUserSettingsRequest,
} from "../api";
import type { BasicUserInfo, UserSettings } from "../types";

const PASSWORD_REGEX =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;

const DEFAULT_SETTINGS: UserSettings = {
  pushEnabled: true,
  communityAlertEnabled: true,
  portfolioAlertEnabled: true,
  soundEnabled: true,
};

function formatJoinedDate(dateValue?: string): string {
  if (!dateValue) {
    return "-";
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function SettingsPage() {
  const router = useRouter();
  const [userInfo, setUserInfo] = useState<BasicUserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNewPasswordConfirm, setShowNewPasswordConfirm] = useState(false);

  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSavingSetting, setIsSavingSetting] = useState(false);
  const [settingStatus, setSettingStatus] = useState<string | null>(null);
  const [settingError, setSettingError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let isMounted = true;

    async function loadInitialData() {
      setIsLoading(true);
      setIsLoadingSettings(true);
      setErrorMessage(null);
      setSettingError(null);

      try {
        const [info, loadedSettings] = await Promise.all([
          getMyBasicInfoRequest(),
          getUserSettingsRequest(),
        ]);
        if (isMounted) {
          setUserInfo(info);
          setSettings(loadedSettings);
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }
        const message =
          err instanceof Error ? err.message : "설정 정보를 불러오지 못했습니다.";
        setErrorMessage(message);
        setSettingError(message);

        if (!getAccessToken()) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setIsLoadingSettings(false);
        }
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  async function handleToggleSetting(key: keyof UserSettings) {
    const previous = settings;
    const nextValue = !settings[key];

    setSettingError(null);
    setSettingStatus("저장 중...");
    setIsSavingSetting(true);
    setSettings((prev) => ({ ...prev, [key]: nextValue }));

    try {
      const updated = await updateUserSettingsRequest({ [key]: nextValue });
      setSettings(updated);
      setSettingStatus("설정이 자동 저장되었습니다.");
    } catch (err) {
      setSettings(previous);
      setSettingStatus(null);
      const message =
        err instanceof Error ? err.message : "설정 저장에 실패했습니다.";
      setSettingError(message);

      if (!getAccessToken()) {
        router.replace("/login");
      }
    } finally {
      setIsSavingSetting(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError("현재 비밀번호를 입력해 주세요.");
      return;
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      setPasswordError(
        "새 비밀번호는 8자 이상이며 영문, 숫자, 특수문자를 모두 포함해야 합니다."
      );
      return;
    }

    if (newPassword !== newPasswordConfirm) {
      setPasswordError("새 비밀번호와 새 비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    setIsSubmittingPassword(true);
    try {
      const message = await changePasswordRequest({
        currentPassword,
        newPassword,
        newPasswordConfirm,
      });
      setPasswordSuccess(message);
      setCurrentPassword("");
      setNewPassword("");
      setNewPasswordConfirm("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "비밀번호 변경에 실패했습니다.";
      setPasswordError(message);

      if (!getAccessToken()) {
        router.replace("/login");
      }
    } finally {
      setIsSubmittingPassword(false);
    }
  }

  return (
    <main>
      <h1>계정 설정</h1>

      <section aria-label="기본 회원 정보">
        <h2>기본 회원 정보</h2>

        {isLoading && <p>회원 정보를 불러오는 중...</p>}

        {!isLoading && errorMessage && <p role="alert">{errorMessage}</p>}

        {!isLoading && !errorMessage && userInfo && (
          <dl>
            <div>
              <dt>닉네임</dt>
              <dd>{userInfo.nickname || "-"}</dd>
            </div>
            <div>
              <dt>이메일</dt>
              <dd>{userInfo.email || "-"}</dd>
            </div>
            <div>
              <dt>가입일</dt>
              <dd>{formatJoinedDate(userInfo.createdAt)}</dd>
            </div>
          </dl>
        )}
      </section>

      <section aria-label="비밀번호 변경">
        <h2>비밀번호 변경</h2>

        <form onSubmit={handlePasswordSubmit}>
          <div>
            <label htmlFor="current-password">현재 비밀번호</label>
            <input
              id="current-password"
              type={showCurrentPassword ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
            >
              {showCurrentPassword ? "숨기기" : "표시"}
            </button>
          </div>

          <div>
            <label htmlFor="new-password">새 비밀번호</label>
            <input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="영문, 숫자, 특수문자 포함 8자 이상"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
            >
              {showNewPassword ? "숨기기" : "표시"}
            </button>
          </div>

          <div>
            <label htmlFor="new-password-confirm">새 비밀번호 확인</label>
            <input
              id="new-password-confirm"
              type={showNewPasswordConfirm ? "text" : "password"}
              value={newPasswordConfirm}
              onChange={(e) => setNewPasswordConfirm(e.target.value)}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowNewPasswordConfirm((prev) => !prev)}
            >
              {showNewPasswordConfirm ? "숨기기" : "표시"}
            </button>
          </div>

          {passwordError && <p role="alert">{passwordError}</p>}
          {passwordSuccess && <p>{passwordSuccess}</p>}

          <button type="submit" disabled={isSubmittingPassword}>
            {isSubmittingPassword ? "변경 중..." : "비밀번호 변경"}
          </button>
        </form>
      </section>

      <section aria-label="알림 및 오디오 설정">
        <h2>알림 및 오디오 설정</h2>

        {isLoadingSettings ? (
          <p>설정을 불러오는 중...</p>
        ) : (
          <div>
            <div>
              <label>
                <input
                  type="checkbox"
                  checked={settings.pushEnabled}
                  disabled={isSavingSetting}
                  onChange={() => handleToggleSetting("pushEnabled")}
                />
                전체 알림 수신
              </label>
            </div>

            <div>
              <label>
                <input
                  type="checkbox"
                  checked={settings.communityAlertEnabled}
                  disabled={isSavingSetting || !settings.pushEnabled}
                  onChange={() => handleToggleSetting("communityAlertEnabled")}
                />
                커뮤니티 알림
              </label>
            </div>

            <div>
              <label>
                <input
                  type="checkbox"
                  checked={settings.portfolioAlertEnabled}
                  disabled={isSavingSetting || !settings.pushEnabled}
                  onChange={() => handleToggleSetting("portfolioAlertEnabled")}
                />
                포트폴리오·종목 알림
              </label>
            </div>

            <div>
              <label>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  disabled={isSavingSetting}
                  onChange={() => handleToggleSetting("soundEnabled")}
                />
                알림·효과음 오디오
              </label>
            </div>

            {settingStatus && <p>{settingStatus}</p>}
            {settingError && <p role="alert">{settingError}</p>}
          </div>
        )}
      </section>
    </main>
  );
}