export type HistoryAnalyticsPeriod = "week" | "month" | "year" | "all";

export function historyAnalyticsStart(period: HistoryAnalyticsPeriod, now: Date): number {
  if (period === "all") return Number.MIN_SAFE_INTEGER;
  const start = new Date(now);
  if (period === "week") {
    start.setDate(start.getDate() - 7);
    return start.getTime();
  }
  const day = start.getDate();
  start.setDate(1);
  if (period === "month") start.setMonth(start.getMonth() - 1);
  else start.setFullYear(start.getFullYear() - 1);
  const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  start.setDate(Math.min(day, lastDay));
  return start.getTime();
}
