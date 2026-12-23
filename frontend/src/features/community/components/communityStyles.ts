export const panel = "rounded-[14px] border border-border bg-surface";
export const field = "w-full min-w-0 rounded-[9px] border border-border bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-ink-muted focus:border-primary focus:ring-1 focus:ring-primary";
export const primaryButton = "inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50";
export const secondaryButton = "inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] border border-border bg-surface px-3 text-sm text-ink-secondary hover:bg-surface-subtle hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
export const backLink = "inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-primary";
export const errorBanner = "rounded-[9px] border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-[#C13540]";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" });

export function formatCommunityDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}
