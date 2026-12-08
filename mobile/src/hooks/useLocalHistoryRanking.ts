import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { sessionsRepo } from "@/db/repogitories/sessions";
import { historyAnalyticsStart, type HistoryAnalyticsPeriod } from "@/lib/funcs/historyAnalyticsRange";
import { rankSessionParticipants } from "@/lib/funcs/rankSessionParticipants";
import { rankSessionWorlds } from "@/lib/funcs/rankSessionWorlds";

export function useLocalHistoryRanking(enabled: boolean, revision: number, period: HistoryAnalyticsPeriod) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["local-history-ranking", user?.id, revision, period],
    enabled: enabled && !!user?.id,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      if (!user?.id) throw new Error("A signed-in user is required");
      const end = Date.now();
      const start = historyAnalyticsStart(period, new Date(end));
      const [sessions, snapshot] = await Promise.all([
        sessionsRepo.getByRange(start, end),
        sessionsRepo.getSyncSnapshot(),
      ]);
      return {
        ranking: rankSessionParticipants(sessions, user.id, start, end),
        worlds: rankSessionWorlds(sessions, start, end),
        lastSyncTime: snapshot.lastSyncTime,
      };
    },
  });
}
