"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "@/features/auth/components/LogoutButton";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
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

const card = "flex min-w-0 flex-col gap-4 rounded-[14px] border border-border bg-surface p-4 sm:p-6";
const cardHeader = "flex flex-col gap-1 border-b border-border pb-3";
const description = "text-[13px] leading-[18px] text-ink-secondary";
const field = "h-11 w-full min-w-0 rounded-[9px] border border-border px-4 text-sm";
const button = "min-h-10 rounded-[9px] border border-border bg-surface-subtle px-5 text-sm font-semibold text-ink transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 enabled:hover:bg-primary-tint enabled:hover:text-primary";

function PasswordField({ id, label, value, visible, onChange, onToggle, autoComplete, placeholder }: {
  id: string;
  label: string;
  value: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
  autoComplete: "current-password" | "new-password";
  placeholder: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label className="text-[13px] font-semibold" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          className={`${field} bg-surface pr-12 placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary`}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
        />
        <button
          type="button"
          aria-label={`${label} ${visible ? "숨기기" : "표시"}`}
          onClick={onToggle}
          className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-md text-ink-secondary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <LayoutIcon name={visible ? "visibility_off" : "visibility"} />
        </button>
      </div>
    </div>
  );
}

function SettingSwitch({ label, detail, checked, disabled, onChange }: {
  label: string;
  detail: string;
  checked: boolean;
  disabled: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className={description}>{detail}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        onClick={onChange}
        className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full px-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${checked ? "bg-primary" : "bg-ink-muted"}`}
      >
        <span aria-hidden="true" className={`h-4 w-4 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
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
        const [infoResult, settingsResult] = await Promise.allSettled([
          getMyBasicInfoRequest(),
          getUserSettingsRequest(),
        ]);
        if (!isMounted) {
          return;
        }
        if (infoResult.status === "fulfilled") {
          setUserInfo(infoResult.value);
        } else {
          setErrorMessage(
            infoResult.reason instanceof Error
              ? infoResult.reason.message
              : "기본 회원 정보를 불러오지 못했습니다."
          );
        }
        if (settingsResult.status === "fulfilled") {
          setSettings(settingsResult.value);
        } else {
          setSettingError(
            settingsResult.reason instanceof Error
              ? settingsResult.reason.message
              : "알림 및 오디오 설정을 불러오지 못했습니다."
          );
        }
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
    <div className="flex flex-col gap-6 text-ink">
      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold leading-9 tracking-tight">계정 설정</h1>
        <p className="text-sm leading-5 text-ink-secondary">
          프로필 정보, 비밀번호, 알림 및 오디오 설정을 관리합니다.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <section className={card} aria-labelledby="settings-profile">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex min-w-0 items-center gap-4">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xl font-bold text-primary">
                  {userInfo?.nickname.trim().slice(0, 1) || <LayoutIcon name="manage_accounts" />}
                </span>
                <div>
                  <h2 id="settings-profile" className="font-semibold">기본 회원 정보</h2>
                  <p className={description}>커뮤니티 활동에 표시되는 기본 회원 정보입니다.</p>
                </div>
              </div>
              {userInfo?.createdAt && (
                <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs text-ink-secondary">
                  가입일 {formatJoinedDate(userInfo.createdAt)}
                </span>
              )}
            </div>

            {isLoading && <p className={description} role="status">회원 정보를 불러오는 중...</p>}
            {!isLoading && errorMessage && <p className="text-sm text-danger" role="alert">{errorMessage}</p>}
            {userInfo && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold">
                  닉네임
                  <input readOnly value={userInfo.nickname || "—"} className={`${field} bg-surface-subtle font-normal text-ink-secondary`} />
                </label>
                <label className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold">
                  이메일
                  <input readOnly type="email" value={userInfo.email} className={`${field} bg-surface-subtle font-normal text-ink-secondary`} />
                </label>
              </div>
            )}
          </section>

          <form className={card} aria-labelledby="settings-password" onSubmit={handlePasswordSubmit}>
            <div className={cardHeader}>
              <h2 id="settings-password" className="font-semibold">비밀번호 변경</h2>
              <p className={description}>8자 이상으로 영문, 숫자, 특수문자를 조합해 주세요.</p>
            </div>
            <PasswordField id="current-password" label="현재 비밀번호" value={currentPassword}
              visible={showCurrentPassword} onChange={setCurrentPassword}
              onToggle={() => setShowCurrentPassword((prev) => !prev)}
              autoComplete="current-password" placeholder="현재 비밀번호를 입력하세요" />
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField id="new-password" label="새 비밀번호" value={newPassword}
                visible={showNewPassword} onChange={setNewPassword}
                onToggle={() => setShowNewPassword((prev) => !prev)}
                autoComplete="new-password" placeholder="새 비밀번호 입력" />
              <PasswordField id="new-password-confirm" label="새 비밀번호 확인" value={newPasswordConfirm}
                visible={showNewPasswordConfirm} onChange={setNewPasswordConfirm}
                onToggle={() => setShowNewPasswordConfirm((prev) => !prev)}
                autoComplete="new-password" placeholder="새 비밀번호 다시 입력" />
            </div>
            {passwordError && <p className="text-sm text-danger" role="alert">{passwordError}</p>}
            {passwordSuccess && <p className="text-sm text-success" role="status">{passwordSuccess}</p>}
            <div className="flex justify-end">
              <button className={button} type="submit" disabled={isSubmittingPassword}>
                {isSubmittingPassword ? "변경 중..." : "비밀번호 변경"}
              </button>
            </div>
          </form>

          <section className={card} aria-labelledby="settings-notifications">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 id="settings-notifications" className="font-semibold">알림 설정</h2>
                <p className={description}>커뮤니티와 포트폴리오 알림을 관리합니다.</p>
              </div>
              {!isLoadingSettings && !settingError && (
                <span className={`rounded-full px-3 py-1 text-xs ${settings.pushEnabled ? "bg-success-tint text-[#0F7A58]" : "bg-surface-subtle text-ink-secondary"}`}>
                  알림 {settings.pushEnabled ? "활성화됨" : "비활성화됨"}
                </span>
              )}
            </div>
            {isLoadingSettings ? <p className={description} role="status">설정을 불러오는 중...</p> : (
              <div className="divide-y divide-border">
                <SettingSwitch label="전체 알림 수신" detail="커뮤니티와 포트폴리오 알림을 받습니다."
                  checked={settings.pushEnabled} disabled={isSavingSetting || Boolean(settingError)}
                  onChange={() => handleToggleSetting("pushEnabled")} />
                <SettingSwitch label="커뮤니티 알림" detail="커뮤니티 활동에 대한 알림을 받습니다."
                  checked={settings.communityAlertEnabled} disabled={isSavingSetting || !settings.pushEnabled || Boolean(settingError)}
                  onChange={() => handleToggleSetting("communityAlertEnabled")} />
                <SettingSwitch label="포트폴리오·종목 알림" detail="포트폴리오 및 종목 관련 알림을 받습니다."
                  checked={settings.portfolioAlertEnabled} disabled={isSavingSetting || !settings.pushEnabled || Boolean(settingError)}
                  onChange={() => handleToggleSetting("portfolioAlertEnabled")} />
              </div>
            )}
          </section>

          <section className={card} aria-labelledby="settings-audio">
            <div className={cardHeader}>
              <h2 id="settings-audio" className="font-semibold">오디오 설정</h2>
              <p className={description}>알림에 사용할 소리를 설정합니다.</p>
            </div>
            {isLoadingSettings ? <p className={description} role="status">설정을 불러오는 중...</p> : (
              <SettingSwitch label="알림·효과음 오디오" detail="알림 및 효과음 소리를 켜거나 끕니다."
                checked={settings.soundEnabled} disabled={isSavingSetting || Boolean(settingError)}
                onChange={() => handleToggleSetting("soundEnabled")} />
            )}
          </section>
          {settingStatus && <p className={description} role="status">{settingStatus}</p>}
          {settingError && <p className="text-sm text-danger" role="alert">{settingError}</p>}
        </div>

        <aside className={`${card} lg:col-span-4`} aria-labelledby="settings-account">
          <h2 id="settings-account" className="flex items-center gap-2 font-semibold">
            <span className="text-danger"><LayoutIcon name="warning" /></span>
            계정 관리
          </h2>
          <LogoutButton className={button} label="현재 기기에서 로그아웃" />
        </aside>
      </div>
    </div>
  );
}
