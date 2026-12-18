"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAccessToken, getAccessToken } from "@/shared/lib/auth-token";

export function HeaderAuthButton() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(Boolean(getAccessToken()));
  }, []);

  function handleLogout() {
    clearAccessToken();
    setIsLoggedIn(false);
    router.push("/login");
    router.refresh();
  }

  if (isLoggedIn) {
    return (
      <button type="button" onClick={handleLogout}>
        로그아웃
      </button>
    );
  }

  return <Link href="/login">로그인</Link>;
}