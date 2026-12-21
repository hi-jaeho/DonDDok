export type UserRole = "guest" | "member" | "admin";

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: string;
  section: "main" | "account" | "admin";
  roles: UserRole[];
}

export const ROUTES = {
  home: "/",
  login: "/login",
  signup: "/signup",
  dashboard: "/dashboard",
  stocksSearch: "/stocks/search",
  stocksExplore: "/stocks",
  stockDetail: (stockId: string | number) => `/stocks/${encodeURIComponent(String(stockId))}`,
  portfolio: "/portfolio",
  watchlist: "/watchlist",
  reports: "/reports",
  chat: "/chat",
  community: "/community",
  communityDetail: (postId: string | number) => `/community/${encodeURIComponent(String(postId))}`,
  settings: "/settings",
  admin: "/admin",
} as const;

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "대시보드", href: ROUTES.dashboard, icon: "dashboard", section: "main", roles: ["member", "admin"] },
  { key: "search", label: "종목 검색", href: ROUTES.stocksSearch, icon: "search", section: "main", roles: ["guest", "member", "admin"] },
  { key: "stocks", label: "종목 탐색", href: ROUTES.stocksExplore, icon: "candlestick_chart", section: "main", roles: ["guest", "member", "admin"] },
  { key: "portfolio", label: "포트폴리오", href: ROUTES.portfolio, icon: "pie_chart", section: "main", roles: ["member", "admin"] },
  { key: "reports", label: "데일리 리포트", href: ROUTES.reports, icon: "newspaper", section: "main", roles: ["member", "admin"] },
  { key: "chat", label: "AI 챗봇", href: ROUTES.chat, icon: "smart_toy", section: "main", roles: ["member", "admin"] },
  { key: "community", label: "커뮤니티", href: ROUTES.community, icon: "forum", section: "main", roles: ["guest", "member", "admin"] },
  { key: "settings", label: "계정 설정", href: ROUTES.settings, icon: "manage_accounts", section: "account", roles: ["member", "admin"] },
  { key: "admin", label: "관리자", href: ROUTES.admin, icon: "admin_panel_settings", section: "admin", roles: ["admin"] },
];