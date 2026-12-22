"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { logoutRequest } from "../api";

export default function LogoutButton({ className, label = "로그아웃" }: { className?: string; label?: string }) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logoutRequest();
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <button className={className} type="button" onClick={handleLogout} disabled={isLoggingOut}>
      {isLoggingOut ? "로그아웃 중..." : label}
    </button>
  );
}
