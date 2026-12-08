import { strict as assert } from "node:assert";
import { test } from "node:test";
import { sessionParticipants } from "../src/lib/funcs/sessionParticipants";
import { analyzeSessions } from "../src/lib/funcs/analizeSessions";

const player = (userId: string | undefined, name: string) => ({
  userId,
  name,
  intervals: [{ start: 10, end: 20 }],
  totalDurationMs: 10,
});

test("the signed-in user is separated by ID, not display name", () => {
  const self = player("usr_me", "Same name");
  const other = player("usr_other", "Same name");
  assert.deepEqual(sessionParticipants([self, other], "usr_me"), {
    self,
    others: [other],
  });
  assert.deepEqual(sessionParticipants([self, other], "usr_other"), {
    self: other,
    others: [self],
  });
});

test("missing self or missing IDs leave all recorded players as others", () => {
  const players = [player("usr_other", "Other"), player(undefined, "Legacy")];
  assert.deepEqual(sessionParticipants(players, "usr_me"), {
    self: undefined,
    others: players,
  });
  assert.deepEqual(sessionParticipants(players), {
    self: undefined,
    others: players,
  });
});

test("log projection retains all participant IDs and the instance boundaries", () => {
  const logs = [
    {
      timestamp: 10,
      hash: 1,
      event: { type: "Login", data: { user_id: "usr_me", username: "Me" } },
    },
    {
      timestamp: 20,
      hash: 2,
      event: {
        type: "InstanceJoin",
        data: { instance_id: "wrld_test:1", world_id: "wrld_test" },
      },
    },
    {
      timestamp: 25,
      hash: 3,
      event: {
        type: "PlayerJoin",
        data: { user_id: "usr_me", player_name: "Me" },
      },
    },
    {
      timestamp: 30,
      hash: 4,
      event: {
        type: "PlayerJoin",
        data: { user_id: "usr_other", player_name: "Other" },
      },
    },
    { timestamp: 40, hash: 5, event: { type: "AppStop" } },
  ] as Parameters<typeof analyzeSessions>[0];
  const [session] = analyzeSessions(logs);
  assert.equal(session.startTime, 20);
  assert.equal(session.endTime, 40);
  assert.deepEqual(
    new Set(session.players.map((entry) => entry.userId)),
    new Set(["usr_me", "usr_other"]),
  );
});
