import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Notification } from "../src/generated/vrcapi";
import { extractNotificationContent } from "../src/lib/funcs/extractNotificationContent";

test("preserves notification messages regardless of type", () => {
  assert.deepEqual(
    extractNotificationContent({ type: "invite", message: "Hello" } as Notification),
    { title: "invite", contents: ["Hello"] },
  );
  assert.deepEqual(
    extractNotificationContent({ type: "futureType", message: "" } as Notification),
    { title: "futureType", contents: [] },
  );
});
