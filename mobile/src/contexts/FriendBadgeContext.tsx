import { vrcColors } from "@/configs/vrchat";
import { useFavoriteGroups } from "@/hooks/vrc/useFavoriteGroups";
import { useFavorites } from "@/hooks/vrc/useFavorites";
import { useFriends } from "@/hooks/vrc/useFriends";
import { friendBadgeColors } from "@/lib/funcs/friendBadge";
import { createContext, useContext, useMemo, useRef } from "react";
import { useAuth } from "./AuthContext";
import { useSetting } from "./SettingContext";

type FriendBadgeData = {
  currentUserId?: string;
  friendIds: Set<string>;
  colors: Map<string, string | undefined>;
  defaultColor: string;
};

const Context = createContext<FriendBadgeData>({
  friendIds: new Set(),
  colors: new Map(),
  defaultColor: vrcColors.friend,
});
export const useFriendBadges = () => useContext(Context);

export function FriendBadgeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { settings } = useSetting();
  const { data: friends } = useFriends();
  const { data: favorites } = useFavorites();
  const { data: groups } = useFavoriteGroups();
  const previousFriendIds = useRef(new Set<string>());
  const friendIds = useMemo(() => {
    const ids = new Set((friends ?? []).map((friend) => friend.id));
    const previous = previousFriendIds.current;
    if (ids.size === previous.size && [...ids].every((id) => previous.has(id)))
      return previous;
    previousFriendIds.current = ids;
    return ids;
  }, [friends]);
  const colors = useMemo(
    () =>
      friendBadgeColors(
        favorites,
        groups,
        settings.uiOptions_favoriteFriendGroupColors,
      ),
    [favorites, groups, settings.uiOptions_favoriteFriendGroupColors],
  );
  const value = useMemo(
    () => ({
      currentUserId: user?.id,
      friendIds,
      colors,
      defaultColor: settings.uiOptions_friendBadgeColor,
    }),
    [user?.id, friendIds, colors, settings.uiOptions_friendBadgeColor],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
