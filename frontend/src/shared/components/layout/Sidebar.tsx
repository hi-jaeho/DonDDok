import Link from "next/link";
import { navigation } from "./navigation";

export function Sidebar() {
  return (
    <aside className="sidebar">
      <Link className="brand" href="/dashboard">돈똑</Link>
      <nav aria-label="주 메뉴">
        {navigation.map(({ href, label }) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </nav>
    </aside>
  );
}
