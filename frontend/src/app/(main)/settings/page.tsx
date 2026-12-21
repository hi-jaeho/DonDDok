"use client";

import React, { useEffect, useState } from "react";
import { clearAccessToken, getAccessToken } from "@/shared/lib/auth-token";

type SettingsState = {
  nickname: string;
  email: string;
  joinedAt: string;
  allAlerts: boolean;
  reportAlerts: boolean;
  disclosureAlerts: boolean;
  autoPlayNextAudio: boolean;
  playbackSpeed: 1.0 | 1.2 | 1.5;
};

const DEFAULT_SETTINGS: SettingsState = {
  nickname: "회원",
  email: "",
  joinedAt: "",
  allAlerts: true,
  reportAlerts: true,
  disclosureAlerts: true,
  autoPlayNextAudio: true,
  playbackSpeed: 1.2,
};

function authFetch(input: string, init?: RequestInit) {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(input, {
    ...init,
    headers,
  });
}

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [notice, setNotice] = useState<string | null>(null);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [meRes, settingsRes] = await Promise.allSettled([
          authFetch("/api/v1/users/me"),
          authFetch("/api/v1/settings"),
        ]);

        const nextState: SettingsState = { ...DEFAULT_SETTINGS };

        if (meRes.status === "fulfilled" && meRes.value.ok) {
          const me = await meRes.value.json();
          nextState.nickname = me.nickname ?? me.name ?? nextState.nickname;
          nextState.email = me.email ?? "";
          nextState.joinedAt = me.createdAt?.slice(0, 10).replaceAll("-", ".") ?? "";
        }

        if (settingsRes.status === "fulfilled" && settingsRes.value.ok) {
          const s = await settingsRes.value.json();
          nextState.allAlerts = s.allAlerts ?? true;
          nextState.reportAlerts = s.reportAlerts ?? true;
          nextState.disclosureAlerts = s.disclosureAlerts ?? true;
          nextState.autoPlayNextAudio = s.autoPlayNextAudio ?? true;
          nextState.playbackSpeed = s.playbackSpeed ?? 1.2;
        } else {
          setNotice("설정 서버 응답이 불안정해 기본값으로 표시 중입니다.");
        }

        if (active) setForm(nextState);
      } catch {
        if (active) setNotice("설정을 불러오지 못해 기본값으로 표시 중입니다.");
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const toggleAlert = (key: "allAlerts" | "reportAlerts" | "disclosureAlerts") => {
    setForm((prev) => {
      if (key === "allAlerts") {
        const next = !prev.allAlerts;
        return {
          ...prev,
          allAlerts: next,
          reportAlerts: next,
          disclosureAlerts: next,
        };
      }
      const nextVal = !prev[key];
      const updated = { ...prev, [key]: nextVal };
      updated.allAlerts = updated.reportAlerts || updated.disclosureAlerts;
      return updated;
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8 || newPw !== confirmPw) {
      setNotice("비밀번호 규칙(8자 이상)과 확인 일치 여부를 확인해 주세요.");
      return;
    }
    const res = await authFetch("/api/v1/settings/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
    });
    setNotice(res.ok ? "비밀번호가 변경되었습니다." : "비밀번호 변경에 실패했습니다.");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-6 text-slate-900">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">계정 설정</h1>
          <p className="mt-1 text-sm text-slate-500">
            프로필 정보, 비밀번호 변경, 알림 및 리포트 오디오 재생 환경과 계정 관리를 수행합니다.
          </p>
        </div>
        {notice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
            {notice}
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          {/* 기본 회원 정보 */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                  {form.nickname.slice(0, 1)}
                </div>
                <div>
                  <h2 className="text-base font-semibold">기본 회원 정보</h2>
                  <p className="text-xs text-slate-500">
                    커뮤니티 활동 및 리포트에 표시되는 기본 회원 정보입니다.
                  </p>
                </div>
              </div>
              {form.joinedAt && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  가입일 {form.joinedAt}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-600">
                닉네임
                <input
                  readOnly
                  value={form.nickname}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600">
                이메일
                <input
                  readOnly
                  value={form.email}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800"
                />
              </label>
            </div>
          </section>

          {/* 비밀번호 변경 */}
          <form
            onSubmit={handlePasswordSubmit}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <h2 className="text-base font-semibold">비밀번호 변경</h2>
              <p className="text-xs text-slate-500">
                8자 이상 영문, 숫자, 특수문자를 조합해 주기적으로 변경하세요.
              </p>
            </div>

            <label className="block text-xs font-medium text-slate-600">
              현재 비밀번호
              <div className="relative mt-1.5">
                <input
                  type={showPw.current ? "text" : "password"}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="현재 비밀번호를 입력하세요"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => ({ ...p, current: !p.current }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500"
                >
                  {showPw.current ? "숨김" : "표시"}
                </button>
              </div>
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-600">
                새 비밀번호
                <div className="relative mt-1.5">
                  <input
                    type={showPw.next ? "text" : "password"}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="새 비밀번호 입력"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-12 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, next: !p.next }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500"
                  >
                    {showPw.next ? "숨김" : "표시"}
                  </button>
                </div>
              </label>

              <label className="block text-xs font-medium text-slate-600">
                새 비밀번호 확인
                <div className="relative mt-1.5">
                  <input
                    type={showPw.confirm ? "text" : "password"}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="새 비밀번호 다시 입력"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-12 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, confirm: !p.confirm }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500"
                  >
                    {showPw.confirm ? "숨김" : "표시"}
                  </button>
                </div>
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                비밀번호 변경
              </button>
            </div>
          </form>

          {/* 알림 설정 */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">알림 설정</h2>
                <p className="text-xs text-slate-500">
                  데일리 리포트 및 주요 변동 알림을 가입된 이메일로 발송합니다.
                </p>
              </div>
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                이메일 알림 활성화됨
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {[
                {
                  key: "allAlerts" as const,
                  title: "전체 알림 활성화",
                  desc: "리포트 발행 및 보유 종목 주요 변동 알림을 모두 수신합니다.",
                  checked: form.allAlerts,
                },
                {
                  key: "reportAlerts" as const,
                  title: "데일리·맞춤 리포트 발행 알림",
                  desc: "매일 오전 리포트 및 내 포트폴리오 맞춤 요약이 생성되면 알려드립니다.",
                  checked: form.reportAlerts,
                },
                {
                  key: "disclosureAlerts" as const,
                  title: "보유 종목 공시·급등락 알림",
                  desc: "보유 포트폴리오 종목의 신규 공시 분석 및 주요 시세 변동 시 알려드립니다.",
                  checked: form.disclosureAlerts,
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <div className="text-sm font-medium">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    onClick={() => toggleAlert(item.key)}
                    className={`h-6 w-11 rounded-full transition ${
                      item.checked ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 translate-x-0.5 rounded-full bg-white transition ${
                        item.checked ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 리포트·오디오 재생 설정 */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="text-base font-semibold">리포트·오디오 재생 설정</h2>
              <p className="text-xs text-slate-500">
                데일리 리포트 및 오디오 브리핑 기본 동작을 설정합니다.
              </p>
            </div>

            <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-100 p-3.5">
              <div>
                <div className="text-sm font-medium">시황 오디오 종료 후 맞춤 오디오 자동 재생</div>
                <div className="text-xs text-slate-500">
                  시황 오디오 리포트 재생이 끝나면 내 포트폴리오 맞춤 오디오를 이어서 재생합니다.
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.autoPlayNextAudio}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, autoPlayNextAudio: e.target.checked }))
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">기본 오디오 재생 속도</div>
                <div className="text-xs text-slate-500">
                  오디오 리포트 재생 시 기본으로 적용할 배속을 선택합니다.
                </div>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 p-1">
                {([1.0, 1.2, 1.5] as const).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, playbackSpeed: speed }))}
                    className={`rounded-md px-3 py-1 text-xs font-medium ${
                      form.playbackSpeed === speed
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {speed.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* 우측 계정 관리 */}
        <aside className="h-fit space-y-4 rounded-xl border border-rose-200 bg-rose-50/40 p-5">
          <div className="flex items-center gap-2 text-rose-700">
            <span className="font-semibold">계정 관리</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            회원 탈퇴 시 등록된 포트폴리오와 맞춤 리포트 기록이 모두 삭제되며 복구할 수 없습니다.
          </p>
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                authFetch("/api/v1/auth/logout", { method: "POST" }).finally(() => {
                  clearAccessToken();
                  window.location.href = "/login";
                });
              }}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              현재 기기에서 로그아웃
            </button>
            <button
              type="button"
              onClick={() => setNotice("회원 탈퇴 확인 모달을 연결해 주세요.")}
              className="w-full rounded-lg border border-rose-200 bg-rose-100/70 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              회원 탈퇴
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}