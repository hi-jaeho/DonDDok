"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "@/shared/api/client";
import { getAccessToken, subscribeToAccessToken } from "@/shared/lib/auth-token";

type AccessCheck = {
  pathname: string;
  token: string | null;
  status: "allowed" | "unavailable";
};

export default function RequireAuth({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const token = useSyncExternalStore(subscribeToAccessToken, getAccessToken, () => null);
  const [check, setCheck] = useState<AccessCheck | null>(null);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    if (!token) return;

    const controller = new AbortController();
    const timeout = AbortSignal.timeout(5000);
    const signal = AbortSignal.any([controller.signal, timeout]);

    async function verifyAccess() {
      try {
        const response = await apiFetch("/api/v1/users/me", { cache: "no-store", signal });
        if (controller.signal.aborted || getAccessToken() !== token) return;

        if (response.status === 401 || response.status === 403) {
          router.replace("/login");
          return;
        }

        setCheck({ pathname, token, status: response.ok ? "allowed" : "unavailable" });
      } catch {
        if (!controller.signal.aborted) {
          setCheck({ pathname, token, status: "unavailable" });
        }
      }
    }

    void verifyAccess();
    return () => controller.abort();
  }, [pathname, router, token]);

  if (token && check?.pathname === pathname && check.token === token) {
    if (check.status === "allowed") return children;
    return <p role="alert">인증 상태를 확인할 수 없습니다. 페이지를 새로고침해 주세요.</p>;
  }

  return <p role="status">로그인 상태를 확인하고 있습니다.</p>;
}
