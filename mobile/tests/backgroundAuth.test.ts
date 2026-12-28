import { strict as assert } from "node:assert";
import { test } from "node:test";
import { withAuthMutationLock } from "../src/lib/backgroundAuth";

test("serializes authentication changes and releases the lock after failure", async () => {
  const events: string[] = [];
  let unblock!: () => void;
  const waiting = new Promise<void>((resolve) => { unblock = resolve; });
  const first = withAuthMutationLock(async () => {
    events.push("background-start");
    await waiting;
    events.push("background-end");
    throw new Error("failed");
  });
  const second = withAuthMutationLock(async () => { events.push("logout"); });
  await Promise.resolve();
  assert.deepEqual(events, ["background-start"]);
  unblock();
  await assert.rejects(first);
  await second;
  assert.deepEqual(events, ["background-start", "background-end", "logout"]);
});
