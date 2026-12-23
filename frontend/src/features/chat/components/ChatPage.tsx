"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { getAccessToken, subscribeToAccessToken } from "@/shared/lib/auth-token";
import { chatApi } from "../api";
import MarkdownMessage from "./MarkdownMessage";
import type { ChatMessage, ChatSession } from "../types";

const suggestions = [
  "삼성전자 실적을 간단히 알려줘",
  "요즘 시장에서 주목할 점은 뭐야?",
  "PER과 PBR은 어떻게 달라?",
];

export default function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [error, setError] = useState("");
  const accessToken = useSyncExternalStore(subscribeToAccessToken, getAccessToken, () => null);
  const [contextToken, setContextToken] = useState<string | null>(null);
  const includePortfolioContext = accessToken !== null && contextToken === accessToken;
  const [pendingAction, setPendingAction] = useState<{
    type: "rename" | "delete";
    session: ChatSession;
  } | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const refreshSessions = useCallback(async () => {
    const data = await chatApi.listSessions();
    setSessions(data);
  }, []);

  useEffect(() => {
    refreshSessions().catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : "대화 목록을 불러오지 못했습니다.");
    });
  }, [refreshSessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const startNewChat = () => {
    if (loading) return;
    setSessionId(null);
    setMessages([]);
    setInput("");
    setError("");
    setContextToken(null);
  };

  const openSession = async (item: ChatSession) => {
    if (loading) return;
    setError("");
    try {
      const history = await chatApi.listMessages(item.sessionId);
      setSessionId(item.sessionId);
      setMessages(history);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "대화를 불러오지 못했습니다.");
    }
  };

  const submit = async (event?: FormEvent, suggested?: string) => {
    event?.preventDefault();
    const question = (suggested ?? input).trim();
    if (!question || loading || question.length > 2000) return;

    const activeId = sessionId;
    const pendingId = `pending-${Date.now()}`;
    setInput("");
    setError("");
    setLoading(true);
    setMessages((current) => [
      ...current,
      { messageId: pendingId, role: "USER", content: question },
      { messageId: `${pendingId}-answer`, role: "ASSISTANT", content: "" },
    ]);

    try {
      await chatApi.stream(
        question,
        activeId,
        includePortfolioContext && contextToken === getAccessToken(),
        (newSessionId, title) => {
          setSessionId(newSessionId);
          setSessions((current) => {
            const existing = current.filter((item) => item.sessionId !== newSessionId);
            return [{ sessionId: newSessionId, title, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...existing];
          });
        },
        (delta) => {
          setMessages((current) => {
            const next = [...current];
            const last = next[next.length - 1];
            if (last?.role === "ASSISTANT") next[next.length - 1] = { ...last, content: last.content + delta };
            return next;
          });
        },
      );
      await refreshSessions();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "답변 생성에 실패했습니다.");
      setMessages((current) => {
        const last = current[current.length - 1];
        return last?.role === "ASSISTANT" && !last.content ? current.slice(0, -1) : current;
      });
    } finally {
      setLoading(false);
    }
  };

  const renameSession = (item: ChatSession) => {
    setRenameTitle(item.title);
    setPendingAction({ type: "rename", session: item });
  };

  const confirmRenameSession = async (item: ChatSession) => {
    const title = renameTitle.trim();
    if (!title || title === item.title) return;
    setPendingAction(null);
    try {
      const updated = await chatApi.renameSession(item.sessionId, title);
      setSessions((current) => current.map((session) => session.sessionId === item.sessionId ? { ...session, title: updated.title } : session));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "제목을 바꾸지 못했습니다.");
    }
  };

  const deleteSession = (item: ChatSession) => {
    setPendingAction({ type: "delete", session: item });
  };

  const confirmDeleteSession = async (item: ChatSession) => {
    setPendingAction(null);
    try {
      await chatApi.deleteSession(item.sessionId);
      setSessions((current) => current.filter((session) => session.sessionId !== item.sessionId));
      if (sessionId === item.sessionId) startNewChat();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "대화를 삭제하지 못했습니다.");
    }
  };

  return (
    <main className="app-workspace chat-page">
      <header className="chat-heading">
        <div>
          <h1>AI 투자 어시스턴트</h1>
          <p>궁금한 종목이나 투자 용어를 물어보세요.</p>
        </div>
        <div className="chat-heading-actions">
          <button className="chat-secondary-button" type="button" onClick={() => setHistoryOpen((open) => !open)}>
            <LayoutIcon name="history" /> {historyOpen ? "기록 숨기기" : "대화 기록"}
          </button>
          <button className="chat-primary-button" type="button" onClick={startNewChat} disabled={loading}>
            <LayoutIcon name="add_comment" /> 새 대화
          </button>
        </div>
      </header>

      {error && <p className="chat-error" role="alert">{error}</p>}

      <section className={`chat-layout${historyOpen ? " has-history" : ""}`}>
        <div className="chat-thread">
          <div className="chat-messages" aria-live="polite" aria-label="대화 내용">
            {messages.length === 0 ? (
              <div className="chat-empty-state">
                <div className="chat-empty-icon"><LayoutIcon name="smart_toy" /></div>
                <h2>무엇을 도와드릴까요?</h2>
                <p>질문을 입력하거나 예시 질문을 선택해 시작하세요.</p>
                <div className="chat-suggestions">
                  {suggestions.map((suggestion) => (
                    <button key={suggestion} type="button" onClick={() => submit(undefined, suggestion)} disabled={loading}>
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : messages.map((message) => (
              <article className={`chat-message ${message.role === "USER" ? "from-user" : "from-assistant"}`} key={message.messageId}>
                {message.role === "ASSISTANT" && <div className="chat-avatar"><LayoutIcon name="smart_toy" /></div>}
                <div className="chat-bubble">
                  {!message.content ? (
                    <p className="chat-thinking">답변을 작성하고 있어요…</p>
                  ) : message.role === "ASSISTANT" ? (
                    <MarkdownMessage content={message.content} />
                  ) : (
                    <p>{message.content}</p>
                  )}
                </div>
              </article>
            ))}
            <div ref={bottomRef} />
          </div>

          <form className="chat-composer" onSubmit={(event) => submit(event)}>
            {accessToken && (
              <label className="chat-context-option">
                <input
                  type="checkbox"
                  checked={includePortfolioContext}
                  onChange={(event) => setContextToken(event.target.checked ? accessToken : null)}
                  disabled={loading}
                />
                <span>내 정보와 포트폴리오 참고<br />
                  <small>켜면 Gemini에 닉네임과 포트폴리오를 보내요. 답변에 나온 정보는 대화 기록에 남아요.</small>
                </span>
              </label>
            )}
            <textarea
              aria-label="AI 챗봇 질문 입력"
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, 2000))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              maxLength={2000}
              placeholder="종목, 재무지표, 시장 이슈에 대해 질문하세요..."
              rows={2}
              disabled={loading}
            />
            <div className="chat-composer-footer">
              <span>{input.length.toLocaleString()} / 2,000</span>
              <button className="chat-primary-button" type="submit" disabled={loading || !input.trim()}>
                {loading ? "답변 중…" : "전송"} <LayoutIcon name="send" />
              </button>
            </div>
          </form>
          <p className="chat-disclaimer">AI 답변은 투자 참고 정보이며, 투자 권유나 수익을 보장하지 않습니다.</p>
        </div>

        {historyOpen && (
          <aside className="chat-history" aria-label="이전 대화 내역">
            <h2>이전 대화</h2>
            {sessions.length === 0 ? (
              <p className="chat-history-empty">저장된 대화가 없습니다.</p>
            ) : (
              <ul>
                {sessions.map((item) => (
                  <li key={item.sessionId} className={sessionId === item.sessionId ? "is-active" : ""}>
                    <button className="chat-history-open" type="button" onClick={() => void openSession(item)}>
                      <span>{item.title}</span>
                      <small>{new Date(item.updatedAt).toLocaleDateString("ko-KR")}</small>
                    </button>
                    <div className="chat-history-actions">
                      <button type="button" aria-label={`${item.title} 제목 수정`} onClick={() => renameSession(item)}>수정</button>
                      <button type="button" aria-label={`${item.title} 삭제`} onClick={() => deleteSession(item)}>삭제</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </section>
      {pendingAction ? (
        <div
          role="presentation"
          onClick={() => setPendingAction(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(15, 23, 42, 0.55)",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-action-title"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "Escape") setPendingAction(null);
            }}
            style={{
              width: "min(420px, 100%)",
              borderRadius: 16,
              background: "#fff",
              padding: 24,
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
            }}
          >
            <h2 id="chat-action-title" style={{ margin: "0 0 12px", fontSize: 20 }}>
              {pendingAction.type === "rename" ? "대화 제목 수정" : "대화 삭제"}
            </h2>
            {pendingAction.type === "rename" ? (
              <>
                <label
                  htmlFor="chat-rename-title"
                  style={{ display: "block", marginBottom: 8, fontWeight: 600 }}
                >
                  대화 제목
                </label>
                <input
                  id="chat-rename-title"
                  autoFocus
                  value={renameTitle}
                  onChange={(event) => setRenameTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      void confirmRenameSession(pendingAction.session);
                    }
                  }}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 10,
                  }}
                />
              </>
            ) : (
              <p style={{ margin: 0, lineHeight: 1.6 }}>
                “{pendingAction.session.title || "새 대화"}” 대화를 삭제할까요?
                삭제한 대화는 복구할 수 없습니다.
              </p>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 20,
              }}
            >
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                style={{
                  padding: "9px 16px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                취소
              </button>
              <button
                type="button"
                autoFocus={pendingAction.type === "delete"}
                disabled={
                  pendingAction.type === "rename" &&
                  (!renameTitle.trim() ||
                    renameTitle.trim() === pendingAction.session.title)
                }
                onClick={() => {
                  if (pendingAction.type === "rename") {
                    void confirmRenameSession(pendingAction.session);
                  } else {
                    void confirmDeleteSession(pendingAction.session);
                  }
                }}
                style={{
                  padding: "9px 16px",
                  border: 0,
                  borderRadius: 10,
                  background:
                    pendingAction.type === "delete" ? "#dc2626" : "#2563eb",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                {pendingAction.type === "rename" ? "수정" : "삭제"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
