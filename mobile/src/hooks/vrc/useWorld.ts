import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useVRChat } from "@/contexts/VRChatContext";
import { World } from "@/generated/vrcapi";
import { vrcQueryKeys } from "@/lib/queryClient";
import { hasVrcIdPrefix } from "@/lib/vrcapiModels";
import { detailQueryFreshness } from "./detailQueryFreshness";

export const useWorld = (worldId?: string, forceRefetch = false) => {
  const auth = useAuth();
  const vrc = useVRChat();
  const queryClient = useQueryClient();
  const accountId = auth.user?.id ?? "";
  const hasValidWorldId = hasVrcIdPrefix(worldId, "wrld_");
  const queryKey = vrcQueryKeys.world(accountId, worldId ?? "");
  const query = useQuery({
    queryKey,
    queryFn: async () =>
      (await vrc.worldsApi.getWorld({ worldId: worldId! })).data,
    enabled: !!accountId && hasValidWorldId,
    ...detailQueryFreshness(forceRefetch),
    meta: { persist: true },
  });
  return {
    ...query,
    refetch: () => queryClient.invalidateQueries({ queryKey }),
    setWorld: (updater: (prev: World | undefined) => World) =>
      queryClient.setQueryData<World>(queryKey, updater),
  };
};
