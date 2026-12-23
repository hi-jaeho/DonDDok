"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAccessToken, getAccessToken, subscribeToAccessToken } from "@/shared/lib/auth-token";

export function HeaderAuthButton() {
  const router = useRouter();
  const token = useSyncExternalStore(subscribeToAccessToken, getAccessToken, () => null);

  function handleLogout() {
    clearAccessToken();
    router.push("/login");
    router.refresh();
  }

  if (token) {
    return (
      <button type="button" onClick={handleLogout}>
        로그아웃
      </button>
    );
  }

  return <Link href="/login">로그인</Link>;
}