import { strict as assert } from "node:assert";
import { test } from "node:test";
import { rankSessionParticipants } from "../src/lib/funcs/rankSessionParticipants";
import type { StoredSession } from "../src/db/schema/sessions";

const session = (players: StoredSession["players"]): StoredSession => ({
  sourceId: "1",
  worldName: "World",
  location: "wrld_test:1",
  startTime: 100,
  endTime: 200,
  durationMs: 100,
  players,
});
const player = (
  userId: string | undefined,
  name: string,
  intervals: [number, number][],
) => ({
  userId,
  name,
  intervals: intervals.map(([start, end]) => ({ start, end })),
  totalDurationMs: 999,
});

test("clips and merges intervals to the session and requested month", () => {
  const result = rankSessionParticipants(
    [
      session([
        player("usr_me", "Me", [[100, 200]]),
        player("usr_friend", "Friend", [
          [90, 140],
          [130, 160],
          [180, 220],
        ]),
        player("usr_friend", "Friend", [[155, 165]]),
        player(undefined, "Unknown", [[100, 200]]),
        player("usr_outside", "Outside", [[100, 150]]),
      ]),
    ],
    "usr_me",
    150,
    190,
  );
  assert.deepEqual(result, [
    { userId: "usr_friend", name: "Friend", durationMs: 25, lastSeen: 190 },
  ]);
});

test("combines sessions, uses the latest name and returns ten in deterministic order", () => {
  const players = Array.from({ length: 12 }, (_, index) =>
    player(`usr_${String(index).padStart(2, "0")}`, `User ${index}`, [
      [100, 120],
    ]),
  );
  const result = rankSessionParticipants(
    [
      session(players),
      {
        ...session([player("usr_11", "Renamed", [[150, 180]])]),
        sourceId: "2",
      },
    ],
    "usr_me",
    100,
    200,
  );
  assert.equal(result.length, 10);
  assert.deepEqual(result[0], {
    userId: "usr_11",
    name: "Renamed",
    durationMs: 50,
    lastSeen: 180,
  });
  assert.deepEqual(
    result.slice(1).map((entry) => entry.userId),
    Array.from({ length: 9 }, (_, i) => `usr_${String(i).padStart(2, "0")}`),
  );
  assert.equal(
    rankSessionParticipants([session(players)], "usr_00", 100, 200).some(
      (entry) => entry.userId === "usr_00",
    ),
    false,
  );
});
