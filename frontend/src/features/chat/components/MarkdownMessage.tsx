import ReactMarkdown from "react-markdown";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkGfm from "remark-gfm";

/**
 * 마크다운으로 전환하기 전에 저장된 HTML 형식 답변을 마크다운으로 바꿔 준다.
 * 새 답변은 백엔드 프롬프트가 마크다운으로 고정하므로 보통 그대로 통과한다.
 */
function normalizeLegacyHtml(content: string): string {
  if (!/<\/?(p|div|strong|b|em|i|ul|ol|li|br|h[1-6]|table|thead|tbody|tr|td|th)\b[^>]*>/i.test(content)) {
    return content;
  }
  return content
    .replace(/<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>/gi, (_, text: string) => `**${text.trim()}**`)
    .replace(/<(?:em|i)>([\s\S]*?)<\/(?:em|i)>/gi, (_, text: string) => `*${text.trim()}*`)
    .replace(/<h[1-6][^>]*>/gi, "\n\n### ")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/li>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|ul|ol)>/gi, "\n\n")
    .replace(/<\/(?:td|th)>/gi, " | ")
    .replace(/<\/(?:tr|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * 챗봇 답변(마크다운)을 렌더링한다.
 * react-markdown은 원본 HTML을 실행하지 않으므로 별도 sanitize 없이 안전하고,
 * remark-gfm이 표·취소선 같은 GitHub 확장 문법을 지원한다.
 * remark-cjk-friendly는 "**PER(주가수익비율)**은"처럼 괄호 뒤에 조사가 붙으면
 * 볼드가 풀리는 CommonMark의 한국어 강조 문제를 보정한다.
 */
export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="chat-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkCjkFriendly]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="chat-markdown-table-wrap">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {normalizeLegacyHtml(content)}
      </ReactMarkdown>
    </div>
  );
}
