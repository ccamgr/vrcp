import { strict as assert } from "node:assert";
import { test } from "node:test";
import { selectBackgroundNotifications } from "../src/lib/backgroundNotifications";

test("an unchanged unread notification is delivered only once across repeated checks", () => {
  const unread = { id: "not_1", seen: false, created_at: "2026-12-01T00:00:00Z" };
  const first = selectBackgroundNotifications([unread], null);
  assert.deepEqual(first.notifications, [unread]);
  const second = selectBackgroundNotifications([unread], first.latest);
  assert.deepEqual(second.notifications, []);
  assert.equal(second.latest, first.latest);
  const third = selectBackgroundNotifications([unread], second.latest);
  assert.deepEqual(third.notifications, []);
  assert.equal(third.latest, first.latest);

  const newer = { id: "not_2", seen: false, created_at: "2026-12-02T00:00:00Z" };
  const next = selectBackgroundNotifications([unread, newer], third.latest);
  assert.deepEqual(next.notifications, [newer]);
  assert.equal(next.latest, newer.created_at);
});
