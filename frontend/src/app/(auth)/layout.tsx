import type { ReactNode } from "react";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";

export default function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell">
      <div className="auth-grid">
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <LayoutIcon name="monitoring" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900">Donddok</div>
              <div className="text-xs text-slate-500">
                AI 주식 투자 의사결정 지원 플랫폼
              </div>
            </div>
          </div>

          <h1 className="text-3xl font-bold leading-tight text-slate-900">
            데이터에 근거한 차분한 투자 판단을 시작하세요.
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-slate-600">
            포트폴리오 자산 비중 분석부터 일일 AI 오디오 브리핑, 실적 손익 흐름 시각화,
            기업 관계 그래프 탐색까지 한 곳에서 확인할 수 있습니다.
          </p>

          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <span className="text-blue-600">✓</span>
              보유 종목 기반 맞춤형 데일리 · 오디오 리포트
            </li>
            <li className="flex items-center gap-2">
              <span className="text-blue-600">✓</span>
              공시 재무 근거 기반 AI 기업 분석 및 질의응답
            </li>
            <li className="flex items-center gap-2">
              <span className="text-blue-600">✓</span>
              공급망 · 고객사 · 지분 관계 그래프 탐색
            </li>
          </ul>
        </section>

        {children}
      </div>
    </main>
  );
}