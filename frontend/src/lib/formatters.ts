export type PriceDirection = "up" | "down" | "flat";

export function formatCurrency(
  value: number | null | undefined,
  currency: "KRW" | "USD" = "KRW"
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  if (currency === "KRW") {
    return `₩${Math.round(value).toLocaleString("ko-KR")}`;
  }
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRate(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function getPriceDirection(change: number | null | undefined): PriceDirection {
  if (change === null || change === undefined || Number.isNaN(change) || change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}

export function getDirectionClass(direction: PriceDirection): string {
  if (direction === "up") return "text-[var(--color-up)]";
  if (direction === "down") return "text-[var(--color-down)]";
  return "text-[var(--color-flat)]";
}

export function formatCompactNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) return `${(value / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

export function formatDateTime(input: string | Date | null | undefined, withTime = true): string {
  if (!input) return "-";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";

  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return withTime
    ? `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute} KST`
    : `${map.year}-${map.month}-${map.day}`;
}