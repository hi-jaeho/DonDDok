import type { ReactNode } from "react";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-workspace">
      <div className="auth-layout">
        <section className="auth-intro" aria-labelledby="auth-intro-title">
          <div className="auth-brand">
            <span className="auth-brand-mark"><LayoutIcon name="analytics" /></span>
            <div>
              <strong>Donddok</strong>
              <p>AI 주식 투자 의사결정 지원 플랫폼</p>
            </div>
          </div>
          <h1 id="auth-intro-title">데이터에 근거한 차분한 투자 판단을 시작하세요.</h1>
          <ul>
            <li><LayoutIcon name="check_circle" />보유 종목 기반 맞춤형 데일리 · 오디오 리포트</li>
            <li><LayoutIcon name="check_circle" />공시 재무 근거 기반 AI 기업 분석 및 질의응답</li>
            <li><LayoutIcon name="check_circle" />공급망·고객사·지분 관계 그래프 탐색</li>
          </ul>
        </section>
        {children}
      </div>
    </main>
  );
}
