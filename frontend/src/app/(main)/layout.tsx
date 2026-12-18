import type { ReactNode } from "react";
import { Sidebar } from "@/shared/components/layout/Sidebar";
import { TopBar } from "@/shared/components/layout/TopBar";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell min-h-screen">
      <Sidebar />
      <div className="app-content">
        <TopBar />
        <main className="app-workspace">{children}</main>
      </div>
    </div>
  );
}
