import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Favorite, LimitedUserFriend } from "../src/generated/vrcapi";
import { deriveFavoriteFriends } from "../src/lib/funcs/deriveFavoriteFriends";

const friend = (id: string, status: LimitedUserFriend["status"]): LimitedUserFriend =>
  ({ id, status, location: "private", last_activity: "" }) as LimitedUserFriend;
const favorite = (favoriteId: string, type: Favorite["type"] = "friend"): Favorite =>
  ({ favoriteId, type }) as Favorite;

test("restored source data is joined without changing either source", () => {
  const friends = [friend("a", "busy"), friend("b", "active"), friend("c", "active")];
  const favorites = [favorite("a"), favorite("b"), favorite("c", "world")];
  assert.deepEqual(deriveFavoriteFriends(friends, favorites).map((item) => item.id), ["b", "a"]);
  assert.deepEqual(friends.map((item) => item.id), ["a", "b", "c"]);
  assert.deepEqual(favorites.map((item) => item.favoriteId), ["a", "b", "c"]);
});

test("updates to either source are reflected and missing sources produce an empty list", () => {
  const friends = [friend("a", "busy"), friend("b", "active")];
  assert.deepEqual(deriveFavoriteFriends(undefined, [favorite("a")]), []);
  assert.deepEqual(deriveFavoriteFriends(friends, undefined), []);
  assert.deepEqual(deriveFavoriteFriends(friends, [favorite("a")]).map((item) => item.id), ["a"]);
  assert.deepEqual(deriveFavoriteFriends(friends, [favorite("b")]).map((item) => item.id), ["b"]);
  assert.equal(deriveFavoriteFriends([friend("a", "active")], [favorite("a")])[0].status, "active");
});
