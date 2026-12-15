import Link from "next/link";

export function TopBar() {
  return (
    <header className="top-bar">
      <Link href="/login">로그인</Link>
    </header>
  );
}
