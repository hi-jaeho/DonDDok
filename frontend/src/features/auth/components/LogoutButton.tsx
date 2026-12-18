"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { logoutRequest } from "../api";

export default function LogoutButton() {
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
    <button type="button" onClick={handleLogout} disabled={isLoggingOut}>
      {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
    </button>
  );
}