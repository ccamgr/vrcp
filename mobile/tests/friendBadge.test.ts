import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Favorite, FavoriteGroup } from "../src/generated/vrcapi";
import { friendBadgeColors, resolveFriendBadgeColor } from "../src/lib/funcs/friendBadge";

test("friend badge colors follow the first group and do not depend on group names shown to users", () => {
  const groups = [
    { id: "id-a", type: "friend", name: "group_0", displayName: "Renamed" },
    { id: "id-b", type: "friend", name: "group_4" },
  ] as FavoriteGroup[];
  const favorites = [
    { type: "friend", favoriteId: "one", tags: ["group_4", "group_0"] },
    { type: "friend", favoriteId: "two", tags: ["group_0", "group_4"] },
    { type: "world", favoriteId: "world", tags: ["group_4"] },
  ] as Favorite[];
  const result = friendBadgeColors(favorites, groups, { "id-b": "#123456" });
  assert.equal(result.get("one"), "#123456");
  assert.equal(result.has("two"), true);
  assert.equal(result.get("two"), undefined);
  assert.equal(result.has("world"), false);
});

test("the default badge color is used for non-favorites and unconfigured groups", () => {
  const groupColors = new Map<string, string | undefined>([["configured", "#123456"], ["unset", undefined]]);
  assert.equal(resolveFriendBadgeColor("configured", groupColors, "#ff0000"), "#123456");
  assert.equal(resolveFriendBadgeColor("unset", groupColors, "#ff0000"), "#ff0000");
  assert.equal(resolveFriendBadgeColor("other", groupColors, "#ff0000"), "#ff0000");
});
