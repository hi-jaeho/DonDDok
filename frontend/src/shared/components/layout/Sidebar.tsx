"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutIcon } from "./LayoutIcon";
import { navigation } from "./navigation";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link className="sidebar-brand" href="/dashboard">
        <span className="sidebar-brand-mark"><LayoutIcon name="analytics" /></span>
        <span>
          <span className="sidebar-brand-name">Donddok</span>
          <span className="sidebar-brand-description">투자 의사결정 지원</span>
        </span>
      </Link>

      <nav aria-label="주 메뉴" className="sidebar-navigation">
        {navigation.map(({ label, items }) => (
          <div key={label} role="group" aria-label={label} className="sidebar-group">
            <p aria-hidden="true" className="sidebar-group-label">{label}</p>
            {items.map(({ href, label: itemLabel, icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} className="sidebar-link">
                  <LayoutIcon name={icon} />
                  <span>{itemLabel}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-account">
        <Link href="/login" className="sidebar-link">
          <LayoutIcon name="login" />
          <span>로그인</span>
        </Link>
      </div>
    </aside>
  );
}
