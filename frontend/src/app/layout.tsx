import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { navigation } from "./navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "돈똑",
  description: "주식 투자 의사결정 지원 서비스",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header>
          <Link className="brand" href="/dashboard">돈똑</Link>
          <nav aria-label="주 메뉴">
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
