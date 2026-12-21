"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { clearAccessToken } from "@/lib/apiClient";
import { Button } from "@/components/common/UiKit";

const NAV_ITEMS = [
  { label: "대시보드", href: ROUTES.dashboard },
  { label: "종목 검색", href: ROUTES.stocks },
  { label: "포트폴리오", href: ROUTES.portfolio },
  { label: "데일리 리포트", href: ROUTES.reports },
  { label: "AI 챗봇", href: ROUTES.chat },
  { label: "커뮤니티", href: ROUTES.community },
  { label: "계정 설정", href: ROUTES.settings },
];

export function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    clearAccessToken();
    router.push(ROUTES.login);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="메뉴 열기"
          >
            메뉴
          </button>
          <Link href={ROUTES.dashboard} className="text-lg font-bold tracking-tight text-[#2563EB]">
            돈똑
          </Link>
        </div>
        <Button variant="ghost" onClick={handleLogout}>
          로그아웃
        </Button>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-3 md:block lg:w-64">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-blue-50 text-[#2563EB]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="w-60 bg-white p-4 shadow-xl">
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <button
              type="button"
              className="flex-1 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="메뉴 닫기"
            />
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>

      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
        투자 참고용 정보이며 최종 투자 판단과 책임은 이용자 본인에게 있습니다.
      </footer>
    </div>
  );
}