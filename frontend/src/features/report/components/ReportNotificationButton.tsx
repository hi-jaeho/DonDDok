"use client";

interface ReportNotificationButtonProps {
  enabled: boolean;
  loading: boolean;
  onToggle: () => void;
}

export function ReportNotificationButton({
  enabled,
  loading,
  onToggle,
}: ReportNotificationButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={loading}
      aria-label={enabled ? "리포트 이메일 알림 끄기" : "리포트 이메일 알림 켜기"}
      aria-pressed={enabled}
      title={enabled ? "리포트 이메일 알림 켜짐" : "리포트 이메일 알림 꺼짐"}
      className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors ${
        enabled
          ? "bg-primary-tint border-primary/30 text-primary hover:bg-primary/15"
          : "bg-surface-subtle border-border text-ink-muted hover:text-ink-secondary"
      } ${loading ? "opacity-50 cursor-wait" : ""}`}
    >
      {enabled ? (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2a2 2 0 0 0-2 2v.34A7.002 7.002 0 0 0 5 11v5l-2 2v1h18v-1l-2-2v-5a7.002 7.002 0 0 0-5-6.66V4a2 2 0 0 0-2-2Zm0 20a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Z" />
        </svg>
      ) : (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
          <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
          <path d="M18 8a6 6 0 0 0-9.33-5" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      )}
    </button>
  );
}
