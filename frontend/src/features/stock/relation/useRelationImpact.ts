"use client";

import { useRef, useState } from "react";
import type { CompanyRelation } from "./types";

type Result = { summary: string; reverse: boolean; basis: string };
type Status = { loading?: boolean; error?: string; result?: Result };

function key(stockId: number, r: CompanyRelation) {
  return [stockId, r.relationId, r.referenceDate].join("/");
}

function reason(status: number) {
  switch (status) {
    case 409: return "다른 요청이 처리 중이거나 공시가 변경됐어요. 잠시 후 다시 시도해 주세요.";
    case 429: return "AI 요청 한도에 도달했어요. 나중에 다시 시도해 주세요.";
    case 404:
    case 422: return "분석할 수 있는 공시 근거를 확인하지 못했어요.";
    default: return "AI 분석을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}

export function useRelationImpact(stockId: number, selected: CompanyRelation | null) {
  const [states, setStates] = useState<Record<string, Status>>({});
  const pending = useRef(new Set<string>());
  const status = selected ? states[key(stockId, selected)] : undefined;

  // 사용자가 직접 선택한 경우에만 실행한다. 요청 결과는 관계별로 관리한다.
  async function request(r: CompanyRelation) {
    const id = key(stockId, r);
    if (r.aiImpactSummary?.trim() || states[id]?.result || pending.current.has(id)
        || r.verificationStatus !== "VERIFIED") return;
    pending.current.add(id);
    setStates(prev => ({ ...prev, [id]: { loading: true } }));
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 45000);
    let message = reason(503);
    try {
      const response = await fetch(
        `/api/v1/stocks/${stockId}/relations/${r.relationId}/impact`,
        {
          method: "POST",
          headers: { "X-Relation-Action": "analyze" },
          cache: "no-store",
          signal: controller.signal,
        }
      );
      if (!response.ok) {
        message = reason(response.status);
        throw new Error();
      }
      const body = await response.json();
      const result: Result = body?.data;
      if (!body?.success || typeof result?.summary !== "string" || !result.summary.trim()) {
        throw new Error();
      }
      setStates(prev => ({ ...prev, [id]: { result } }));
    } catch {
      setStates(prev => ({ ...prev, [id]: { error: message } }));
    } finally {
      window.clearTimeout(timer);
      pending.current.delete(id);
    }
  }

  const result = status?.result;
  // 역방향 조회에서는 공시 기업 기준으로 표시하고 거래 의존도를 뒤집지 않는다.
  const summary = result?.reverse
    ? `${result.basis} 기준 · ${result.summary.replace(/^\[AI 추정 (높음|보통|낮음)\]\s*/, "")}`
    : result?.summary;
  const relation = selected && summary
    ? { ...selected, aiImpactSummary: summary }
    : selected;
  return { request, relation, status };
}
