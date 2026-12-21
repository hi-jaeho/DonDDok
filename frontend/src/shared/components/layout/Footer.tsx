import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4 text-xs text-[var(--color-text-muted)]">
      <div className="mx-auto flex max-w-[var(--workspace-max-width)] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span>© 2026 돈똑(DonDDok)</span>
          <Link href="/terms" className="hover:text-[var(--color-text)]">
            이용약관
          </Link>
          <Link href="/privacy" className="hover:text-[var(--color-text)]">
            개인정보처리방침
          </Link>
        </div>
        <p>
          본 서비스의 시세·리포트·AI 정보는 투자 참고용이며, 최종 투자 판단과 책임은 이용자 본인에게 있습니다.
        </p>
      </div>
    </footer>
  );
}