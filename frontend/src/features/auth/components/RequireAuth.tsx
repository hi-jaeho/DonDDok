"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@/shared/components/layout/LoadingState";
import { apiFetch } from "@/shared/api/client";
import { clearAccessToken, getAccessToken, subscribeToAccessToken } from "@/shared/lib/auth-token";

type AccessCheck = {
  pathname: string;
  token: string | null;
  status: "allowed";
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

        if (!response.ok) {
          clearAccessToken();
          router.replace("/login");
          return;
        }

        setCheck({ pathname, token, status: "allowed" });
      } catch {
        if (!controller.signal.aborted && getAccessToken() === token) {
          clearAccessToken();
          router.replace("/login");
        }
      }
    }

    void verifyAccess();
    return () => controller.abort();
  }, [pathname, router, token]);

  if (token && check?.pathname === pathname && check.token === token) {
    return children;
  }

  return <LoadingState title="화면을 준비하고 있습니다" description="로그인 상태를 확인하고 있습니다." />;
}
