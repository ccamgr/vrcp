export const DESKTOP_SYNC_INTERVAL_MS = 60 * 60 * 1000;

export function isBackgroundSyncDue(lastAttempt: string | null, now: number): boolean {
  if (lastAttempt === null || lastAttempt.trim() === "") return true;
  const timestamp = Number(lastAttempt);
  return !Number.isFinite(timestamp) || timestamp > now || now - timestamp >= DESKTOP_SYNC_INTERVAL_MS;
}
