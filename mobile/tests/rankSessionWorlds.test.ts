import { strict as assert } from "node:assert";
import { test } from "node:test";
import { rankSessionWorlds } from "../src/lib/funcs/rankSessionWorlds";
import type { StoredSession } from "../src/db/schema/sessions";

function session(
  location: string,
  worldName: string,
  startTime: number,
  endTime: number,
): StoredSession {
  return {
    sourceId: location + startTime,
    worldName,
    location,
    startTime,
    endTime,
    durationMs: endTime - startTime,
    players: [],
  };
}

test("clips visits to the requested month and groups instances by world ID", () => {
  const result = rankSessionWorlds(
    [
      session("wrld_a:1", "Old name", 50, 120),
      session("wrld_a:2", "New name", 140, 220),
      session("wrld_b:1", "B", 170, 230),
      session("wrld_old:1", "Old", 20, 100),
      session("invalid", "Unknown", 100, 200),
    ],
    100,
    200,
  );
  assert.equal(result.durationMs, 110);
  assert.equal(result.visits, 3);
  assert.equal(result.worldCount, 2);
  assert.deepEqual(result.ranking[0], {
    worldId: "wrld_a",
    name: "New name",
    durationMs: 80,
    visits: 2,
    lastVisit: 200,
  });
});

test("limits the ranking to ten with stable tie ordering", () => {
  const sessions = Array.from({ length: 12 }, (_, i) =>
    session(`wrld_${String(i).padStart(2, "0")}:1`, `World ${i}`, 100, 110),
  );
  const result = rankSessionWorlds(sessions, 100, 200);
  assert.equal(result.worldCount, 12);
  assert.equal(result.visits, 12);
  assert.equal(result.ranking.length, 10);
  assert.equal(result.ranking[0].worldId, "wrld_00");
  assert.equal(result.ranking[9].worldId, "wrld_09");
});
