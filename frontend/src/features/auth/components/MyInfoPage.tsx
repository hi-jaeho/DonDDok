"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken } from "@/shared/lib/auth-token";
import LogoutButton from "@/features/auth/components/LogoutButton";
import { getMyBasicInfoRequest } from "@/features/settings/api";
import type { BasicUserInfo } from "@/features/settings/types";

function formatJoinedDate(dateValue?: string): string {
  if (!dateValue) {
    return "-";
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function MyInfoPage() {
  const router = useRouter();
  const [userInfo, setUserInfo] = useState<BasicUserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let isMounted = true;

    async function loadUserInfo() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const info = await getMyBasicInfoRequest();
        if (isMounted) {
          setUserInfo(info);
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }
        const message =
          err instanceof Error ? err.message : "회원 정보를 조회할 수 없습니다.";
        setErrorMessage(message);

        if (!getAccessToken()) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadUserInfo();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (isLoading) {
    return <p>회원 정보를 불러오는 중...</p>;
  }

  if (errorMessage) {
    return (
      <div>
        <p role="alert">{errorMessage}</p>
        <LogoutButton />
      </div>
    );
  }

  return (
    <div>
      <div>
        <h1>내 정보</h1>
        <LogoutButton />
      </div>

      <dl>
        <div>
          <dt>닉네임</dt>
          <dd>{userInfo?.nickname || "-"}</dd>
        </div>
        <div>
          <dt>이메일</dt>
          <dd>{userInfo?.email || "-"}</dd>
        </div>
        <div>
          <dt>가입일</dt>
          <dd>{formatJoinedDate(userInfo?.createdAt)}</dd>
        </div>
      </dl>
    </div>
  );
}