import { strict as assert } from "node:assert";
import { test } from "node:test";
import { DESKTOP_SYNC_INTERVAL_MS, isBackgroundSyncDue } from "../src/lib/backgroundSchedule";

test("background desktop sync runs at most hourly and recovers from invalid timestamps", () => {
  const now = 10_000_000;
  assert.equal(isBackgroundSyncDue(null, now), true);
  assert.equal(isBackgroundSyncDue("bad", now), true);
  assert.equal(isBackgroundSyncDue(String(now + 1), now), true);
  assert.equal(isBackgroundSyncDue(String(now - DESKTOP_SYNC_INTERVAL_MS + 1), now), false);
  assert.equal(isBackgroundSyncDue(String(now - DESKTOP_SYNC_INTERVAL_MS), now), true);
});
