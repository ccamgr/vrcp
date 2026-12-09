import type { Favorite, LimitedUserFriend } from "@/generated/vrcapi";
import { sortFriendWithStatus } from "./sortFriendWithStatus";

export function deriveFavoriteFriends(
  friends: LimitedUserFriend[] | undefined,
  favorites: Favorite[] | undefined,
): LimitedUserFriend[] {
  if (!friends || !favorites) return [];
  const ids = new Set(
    favorites.filter((favorite) => favorite.type === "friend").map((favorite) => favorite.favoriteId),
  );
  return sortFriendWithStatus(friends.filter((friend) => ids.has(friend.id)));
}
