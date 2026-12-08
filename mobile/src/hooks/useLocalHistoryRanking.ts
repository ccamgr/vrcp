import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { sessionsRepo } from "@/db/repogitories/sessions";
import { monthAgo } from "@/hooks/useHistoryStatistics";
import { rankSessionParticipants } from "@/lib/funcs/rankSessionParticipants";
import { rankSessionWorlds } from "@/lib/funcs/rankSessionWorlds";

export function useLocalHistoryRanking(enabled: boolean, revision: number) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["local-history-ranking", user?.id, revision],
    enabled: enabled && !!user?.id,
    staleTime: 0,
    retry: false,
    queryFn: async () => {
      if (!user?.id) throw new Error("A signed-in user is required");
      const end = Date.now();
      const start = monthAgo(new Date(end));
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
