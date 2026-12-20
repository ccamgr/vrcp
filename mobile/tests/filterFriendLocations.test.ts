import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Favorite, LimitedUserFriend } from "../src/generated/vrcapi";
import { filterFriendLocations } from "../src/lib/funcs/filterFriendLocations";

test("additional favorite groups are included and can be filtered independently", () => {
  const friends = ["first", "extra", "unlisted"].map((id) => ({ id }) as LimitedUserFriend);
  const favorites = [
    { type: "friend", favoriteId: "first", tags: ["group_0"] },
    { type: "friend", favoriteId: "extra", tags: ["group_4"] },
  ] as Favorite[];
  const filter = { enabledFavoriteGroups: { group_0: false }, includeNonFavorite: false };
  assert.deepEqual(filterFriendLocations(friends, favorites, filter).map((friend) => friend.id), ["extra"]);
  assert.deepEqual(filterFriendLocations(friends, favorites, {
    ...filter,
    enabledFavoriteGroups: { ...filter.enabledFavoriteGroups, group_4: false },
  }), []);
});
