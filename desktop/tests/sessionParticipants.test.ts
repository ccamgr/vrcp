import { strict as assert } from "node:assert";
import { test } from "node:test";
import { sessionParticipants } from "../src/lib/sessionParticipants";

const self = { userId: "usr_me", name: "Same", intervals: [{ start: 10, end: 20 }], totalDurationMs: 10 };
const other = { userId: "usr_other", name: "Same", intervals: [{ start: 15, end: 20 }], totalDurationMs: 5 };

test("separates self by current ID and keeps everyone when self is absent", () => {
  assert.deepEqual(sessionParticipants([self, other], "usr_me"), { self, others: [other] });
  assert.deepEqual(sessionParticipants([self, other], "usr_other"), { self: other, others: [self] });
  assert.deepEqual(sessionParticipants([self, other], "usr_missing"), { self: undefined, others: [self, other] });
  assert.deepEqual(sessionParticipants([self, other]), { self: undefined, others: [self, other] });
});
