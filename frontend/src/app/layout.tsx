import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../styles/variables.css";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "돈똑",
  description: "주식 투자 의사결정 지원 서비스",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0,0"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}