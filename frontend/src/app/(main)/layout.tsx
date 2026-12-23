import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/components/RequireAuth";
import { Sidebar } from "@/shared/components/layout/Sidebar";
import { TopBar } from "@/shared/components/layout/TopBar";

export default function MainLayout({ children }: { children: ReactNode }) {
  const authRequired = (process.env.AUTH_REQUIRED ?? "true") === "true";

  return (
    <div className="app-shell min-h-screen">
      <Sidebar />
      <div className="app-content">
        <TopBar />
        <main className="app-workspace">
          {authRequired ? <RequireAuth>{children}</RequireAuth> : children}
        </main>
      </div>
    </div>
  );
}
