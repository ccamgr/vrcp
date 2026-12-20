import type { Favorite, FavoriteGroup } from "../../generated/vrcapi";

export function friendBadgeColors(
  favorites: Favorite[] | undefined,
  groups: FavoriteGroup[] | undefined,
  colors: Record<string, string>,
): Map<string, string | undefined> {
  const groupsByName = new Map(
    (groups ?? [])
      .filter((group) => group.type === "friend")
      .map((group) => [group.name, group.id]),
  );
  const result = new Map<string, string | undefined>();
  for (const favorite of favorites ?? []) {
    if (favorite.type !== "friend" || result.has(favorite.favoriteId)) continue;
    const groupName = favorite.tags.find((tag) => groupsByName.has(tag));
    if (groupName)
      result.set(favorite.favoriteId, colors[groupsByName.get(groupName)!]);
  }
  return result;
}

export function resolveFriendBadgeColor(
  userId: string,
  groupColors: ReadonlyMap<string, string | undefined>,
  defaultColor: string,
): string {
  return groupColors.get(userId) ?? defaultColor;
}
