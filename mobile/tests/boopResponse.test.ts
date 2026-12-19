import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getBoopResponseError } from "../src/lib/boopResponse";

test("recognizes error responses even when the HTTP request resolves", () => {
  assert.equal(getBoopResponseError({ error: { message: "Bad Request" } }), "Bad Request");
  assert.equal(getBoopResponseError({ success: { status_code: 400, message: "Bad Request" } }), "Bad Request");
  assert.equal(getBoopResponseError({ success: { status_code: 200, message: "User booped!" } }), undefined);
});
