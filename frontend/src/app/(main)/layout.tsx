import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/components/RequireAuth";
import { Sidebar } from "@/shared/components/layout/Sidebar";
import { TopBar } from "@/shared/components/layout/TopBar";
import { Footer } from "@/shared/components/layout/Footer";

export default function MainLayout({ children }: { children: ReactNode }) {
  const content = (
    <div className="app-shell min-h-screen">
      <Sidebar />
      <div className="app-content">
        <TopBar />
        <main className="app-workspace">{children}</main>
        <Footer />
      </div>
    </div>
  );

  return (process.env.AUTH_REQUIRED ?? "true") === "true" ? (
    <RequireAuth>{content}</RequireAuth>
  ) : (
    content
  );
}