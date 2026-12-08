import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useSetting } from "@/contexts/SettingContext";
import axios from "axios";
import type { TFunction } from "i18next";

export interface WorldRecord {
  worldId: string;
  name: string;
  visits: number;
  durationMs: number;
  lastVisit: number;
}
export interface UserRecord {
  userId: string;
  name: string;
  visits: number;
  durationMs: number;
  lastSeen: number;
  worlds: WorldRecord[];
}
interface Statistics {
  users: UserRecord[];
  worlds: WorldRecord[];
  ranking: UserRecord[];
}

export function monthAgo(now: Date): number {
  const result = new Date(now);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() - 1);
  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(day, lastDay));
  return result.getTime();
}

export function useHistoryStatistics(enabled = true) {
  const { user } = useAuth();
  const { settings } = useSetting();
  const url = settings.otherOptions_desktopAppURL;
  return useQuery({
    queryKey: ["vrc", "history-statistics", url, user?.id],
    enabled: enabled && !!url && !!user?.id,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      const now = new Date();
      const { data } = await axios.get<Statistics>(`${url}/statistics`, {
        params: { selfId: user!.id, start: monthAgo(now), end: now.getTime() },
        timeout: 15_000,
      });
      return data;
    },
  });
}

export function historyDuration(ms: number, t: TFunction) {
  const minutes = Math.floor(ms / 60_000);
  return t("historyRecords.duration", {
    hours: Math.floor(minutes / 60),
    minutes: minutes % 60,
  });
}
