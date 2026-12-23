import { apiFetch } from "@/shared/api/client";
import type { ApiEnvelope, ChatMessage, ChatSession } from "./types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(url, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !body.success) {
    throw new Error(body.error?.message ?? "요청을 처리하지 못했습니다.");
  }
  return body.data as T;
}

export const chatApi = {
  listSessions: () => request<ChatSession[]>("/api/v1/chat/sessions"),
  listMessages: (sessionId: number) =>
    request<ChatMessage[]>(`/api/v1/chat/sessions/${sessionId}/messages`),
  renameSession: (sessionId: number, title: string) =>
    request<{ sessionId: number; title: string }>(`/api/v1/chat/sessions/${sessionId}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),
  deleteSession: async (sessionId: number) => {
    const response = await apiFetch(`/api/v1/chat/sessions/${sessionId}`, {
      method: "DELETE",
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) throw new Error("대화 삭제에 실패했습니다.");
  },
  stream: async (
    message: string,
    sessionId: number | null,
    includePortfolioContext: boolean,
    onMeta: (sessionId: number, title: string) => void,
    onToken: (delta: string) => void,
  ) => {
    const response = await apiFetch("/ai/v1/chat/stream", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({ ...(sessionId === null ? {} : { sessionId }), message, includePortfolioContext }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as ApiEnvelope<unknown> | null;
      throw new Error(body?.error?.message ?? "답변 요청에 실패했습니다.");
    }
    if (!response.body) throw new Error("서버가 스트리밍 응답을 지원하지 않습니다.");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let streamError: string | null = null;
    const processEvents = (flush = false) => {
      buffer = buffer.replace(/\r\n/g, "\n");
      const events = buffer.split("\n\n");
      buffer = flush ? "" : (events.pop() ?? "");
      for (const eventText of events) {
        let eventName = "message";
        const data: string[] = [];
        for (const line of eventText.split("\n")) {
          if (line.startsWith("event:")) eventName = line.slice(6).trim();
          if (line.startsWith("data:")) data.push(line.slice(5).trim());
        }
        if (!data.length) continue;
        try {
          const payload = JSON.parse(data.join("\n")) as {
            sessionId?: number;
            title?: string;
            delta?: string;
            message?: string;
          };
          if (eventName === "meta" && payload.sessionId) {
            onMeta(payload.sessionId, payload.title ?? "새 대화");
          } else if (eventName === "token" && payload.delta) {
            onToken(payload.delta);
          } else if (eventName === "error") {
            streamError = payload.message ?? "답변 생성에 실패했습니다.";
          }
        } catch {
          streamError = "서버 응답을 읽을 수 없습니다.";
        }
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      processEvents();
    }
    buffer += decoder.decode();
    processEvents(true);
    if (streamError) throw new Error(streamError);
  },
};
