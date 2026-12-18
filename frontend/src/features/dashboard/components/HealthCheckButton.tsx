"use client";

import { useState } from "react";
import { apiFetch } from "@/shared/api/client";

export function HealthCheckButton() {
  const [statusText, setStatusText] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleCheck() {
    setIsLoading(true);
    try {
      const res = await apiFetch("/api/v1/health");
      const text = await res.text();
      setStatusText(`상태: ${res.status} | 응답: ${text || "OK"}`);
    } catch (err) {
      setStatusText(err instanceof Error ? err.message : "서버 연결 실패");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={handleCheck} disabled={isLoading}>
        {isLoading ? "확인 중..." : "서버 연결 확인"}
      </button>
      {statusText && <p>{statusText}</p>}
    </div>
  );
}